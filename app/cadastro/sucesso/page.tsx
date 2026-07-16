import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import Frame from '../../components/Frame';

export default function PosCarastroPage() {
  return (
    <>
      <Nav />
      <div className="page-hero" style={{ minHeight: 200 }}>
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner" style={{ textAlign: 'center', paddingTop: 60 }}>
          <div style={{ fontSize: 56, marginBottom: 12 }}>🎉</div>
          <h1 className="page-title">Conta Criada!</h1>
          <p className="page-sub" style={{ color: '#4ade80' }}>Bem-vindo ao MuKaBum — a aventura começa agora</p>
        </div>
      </div>

      <div className="wrap page-body" style={{ maxWidth: 640, margin: '0 auto' }}>
        <Frame glow="gold" style={{ padding: 28, marginBottom: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="pos-check">✔ <span>Use o mesmo usuário e senha no launcher do jogo</span></div>
            <div className="pos-check">✔ <span>Rate EXP 999x — suba de nível rapidamente</span></div>
            <div className="pos-check">✔ <span>Eventos diários: Blood Castle, Devil Square e mais</span></div>
            <div className="pos-check">✔ <span>Suporte ativo 7 dias por semana via Tickets</span></div>
          </div>
        </Frame>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <a href="/downloads" className="rune-btn primary" style={{ textAlign: 'center' }}>⬇️ Baixar Cliente</a>
          <a href="/login"     className="rune-btn ghost"   style={{ textAlign: 'center' }}>🔑 Fazer Login</a>
        </div>

        <Frame glow="ember" style={{ padding: 20, marginTop: 20 }}>
          <div className="rune" style={{ fontSize: 13, color: 'var(--ember)', marginBottom: 10 }}>💬 Entre na comunidade</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a href="#" className="dash-shortcut" style={{ flex: 1 }}>Discord</a>
            <a href="#" className="dash-shortcut" style={{ flex: 1 }}>WhatsApp</a>
          </div>
        </Frame>
      </div>

      <style>{`.pos-check{ display:flex; align-items:flex-start; gap:10px; font-size:14px; color:var(--bone); }
        .pos-check span{ color:var(--bone-dim); } .pos-check::before{ content:''; }
        .pos-check>span:first-child{ color:#4ade80; font-weight:700; }`}</style>
      <Footer />
    </>
  );
}

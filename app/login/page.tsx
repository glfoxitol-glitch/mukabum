import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import LoginForm from '../components/LoginForm';

export default function LoginPage() {
  return (
    <>
      <Nav active="/login" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">Entrar</h1>
          <p className="page-sub">Acesse sua conta MuKaBum</p>
        </div>
      </div>

      <div className="wrap page-body" style={{ maxWidth: 420, margin: '0 auto' }}>
        <Frame glow="ember" style={{ padding: 28 }}>
          <LoginForm />
        </Frame>
        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--bone-dim)' }}>
          Não tem conta? <a href="/cadastro" style={{ color: 'var(--ember)', fontWeight: 700 }}>Cadastre-se</a>
        </p>
      </div>
      <Footer />
    </>
  );
}

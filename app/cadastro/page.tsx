import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import RegisterForm from '../components/RegisterForm';

export default function CadastroPage() {
  return (
    <>
      <Nav active="/cadastro" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">Criar Conta</h1>
          <p className="page-sub" style={{ color: 'var(--gold)' }}>🔥 Ganhe 3 dias de VIP Kabum ao criar sua conta!</p>
        </div>
      </div>

      <div className="wrap page-body">
        <Frame glow="ember" className="form-card">
          <RegisterForm />
        </Frame>
      </div>
      <Footer />
    </>
  );
}

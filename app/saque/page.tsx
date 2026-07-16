import { redirect } from 'next/navigation';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getSession } from '@/lib/session';
import SaqueForm from './SaqueForm';

export default async function SaquePage() {
  const session = await getSession();
  if (!session) redirect('/login');

  return (
    <>
      <Nav active="/saque" />
      <div className="page-hero" style={{ minHeight: 120 }}>
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner" style={{ paddingTop: 32, paddingBottom: 20 }}>
          <h1 className="page-title" style={{ fontSize: 26 }}>💸 Solicitar Saque</h1>
          <p className="page-sub">Transforme seu saldo em dinheiro via PIX</p>
        </div>
      </div>

      <div className="wrap page-body" style={{ maxWidth: 480, margin: '0 auto' }}>
        <Frame glow="gold" style={{ padding: 28 }}>
          <SaqueForm />
        </Frame>
      </div>
      <Footer />
    </>
  );
}

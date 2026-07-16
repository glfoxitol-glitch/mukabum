import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import PurchaseButton from '../components/PurchaseButton';
import { getPackages } from '@/lib/data';

export const revalidate = 120;

export default async function PacotesPage() {
  const packages = await getPackages();

  return (
    <>
      <Nav active="/pacotes" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">Pacotes</h1>
          <p className="page-sub">VIP e créditos pra turbinar sua jornada</p>
        </div>
      </div>

      <div className="wrap page-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {packages.map((p) => (
            <Frame key={p.id} glow="gold" hoverable style={{ padding: 20 }}>
              {p.vipDays && (
                <span className="pill" style={{ color: 'var(--gold)', borderColor: 'rgba(232,184,75,.3)', background: 'rgba(232,184,75,.1)', marginBottom: 10, display: 'inline-block' }}>
                  {p.vipDays} dias de VIP
                </span>
              )}
              <div style={{ fontWeight: 700, color: 'var(--bone)', fontSize: 16, marginBottom: 6 }}>{p.name}</div>
              <div style={{ fontSize: 12.5, color: 'var(--bone-dim)', marginBottom: 14 }}>{p.description}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--gold)', marginBottom: 12 }}>R$ {p.price.toFixed(2)}</div>
              <PurchaseButton packageId={p.id} label="Comprar" />
            </Frame>
          ))}
        </div>

        {packages.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhum pacote disponível no momento.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

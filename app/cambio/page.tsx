import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import DemoActionButton from '../components/DemoActionButton';
import { getExchangePackages } from '@/lib/data';

export const revalidate = 120;

export default async function CambioPage() {
  const packages = await getExchangePackages();

  return (
    <>
      <Nav active="/cambio" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">Câmbio</h1>
          <p className="page-sub">Troque horas de VIP por créditos</p>
        </div>
      </div>

      <div className="wrap page-body">
        <div style={{ background: 'rgba(232,184,75,.08)', border: '1px solid rgba(232,184,75,.25)', borderRadius: 4, padding: 14, marginBottom: 24, fontSize: 13, color: 'var(--gold)' }}>
          🔧 Esta página está em modo demonstração.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {packages.map((p) => (
            <Frame key={p.id} glow="arcane" hoverable style={{ padding: 20 }}>
              <div style={{ fontWeight: 700, color: 'var(--bone)', fontSize: 16, marginBottom: 6 }}>{p.name}</div>
              <div style={{ fontSize: 12.5, color: 'var(--bone-dim)', marginBottom: 14 }}>{p.description}</div>
              <div style={{ fontSize: 14, color: 'var(--arcane)', marginBottom: 12 }}>{p.hours}h de VIP → créditos</div>
              <DemoActionButton label="Trocar" />
            </Frame>
          ))}
        </div>

        {packages.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhum pacote de câmbio disponível.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

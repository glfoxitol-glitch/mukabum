import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import DemoActionButton from '../components/DemoActionButton';
import { getRaffles } from '@/lib/data';

export const revalidate = 30;

export default async function SorteiosPage() {
  const raffles = await getRaffles();

  return (
    <>
      <Nav active="/sorteios" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">🎟️ Sorteios</h1>
          <p className="page-sub">Compre números e concorra a prêmios</p>
        </div>
      </div>

      <div className="wrap page-body">
        <div style={{ background: 'rgba(232,184,75,.08)', border: '1px solid rgba(232,184,75,.25)', borderRadius: 4, padding: 14, marginBottom: 24, fontSize: 13, color: 'var(--gold)' }}>
          🔧 Modo demonstração — compra de números ainda não está conectada.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {raffles.map((r) => {
            const pct = Math.round((r.numbersSold / r.totalNumbers) * 100);
            return (
              <Frame key={r.id} glow="gold" hoverable style={{ padding: 20 }}>
                <div style={{ fontWeight: 700, color: 'var(--bone)', fontSize: 16, marginBottom: 6 }}>{r.name}</div>
                <div style={{ fontSize: 12.5, color: 'var(--bone-dim)', marginBottom: 14 }}>{r.description}</div>
                <div style={{ background: 'rgba(0,0,0,.4)', borderRadius: 3, height: 8, marginBottom: 6, overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: 'var(--gold)' }} />
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--bone-dim)', marginBottom: 14 }}>{r.numbersSold}/{r.totalNumbers} números vendidos</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--gold)', marginBottom: 12 }}>R$ {r.price.toFixed(2)} / número</div>
                <DemoActionButton label="Comprar Número" />
              </Frame>
            );
          })}
        </div>

        {raffles.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhum sorteio ativo no momento.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

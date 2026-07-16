import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import DemoActionButton from '../components/DemoActionButton';
import { getLootboxes } from '@/lib/data';

export const revalidate = 60;

export default async function LootboxPage() {
  const boxes = await getLootboxes();

  return (
    <>
      <Nav active="/lootbox" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">🎁 Caixas Surpresa</h1>
          <p className="page-sub">Abra e descubra itens raros</p>
        </div>
      </div>

      <div className="wrap page-body">
        <div style={{ background: 'rgba(232,184,75,.08)', border: '1px solid rgba(232,184,75,.25)', borderRadius: 4, padding: 14, marginBottom: 24, fontSize: 13, color: 'var(--gold)' }}>
          🔧 Modo demonstração — a mecânica de abrir e sortear itens ainda não está conectada.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
          {boxes.map((b) => (
            <Frame key={b.id} glow="crimson" hoverable style={{ padding: 20, textAlign: 'center' }}>
              <div style={{ fontSize: 40, marginBottom: 10 }}>🎁</div>
              <div style={{ fontWeight: 700, color: 'var(--bone)', marginBottom: 4 }}>{b.name}</div>
              <div style={{ fontSize: 12, color: 'var(--bone-dim)', marginBottom: 12 }}>{b.description}</div>
              <div className="mono" style={{ color: 'var(--gold)', fontWeight: 700, marginBottom: 12 }}>{b.amount} {b.coin}</div>
              <DemoActionButton label="Abrir Caixa" />
            </Frame>
          ))}
        </div>

        {boxes.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhuma caixa disponível no momento.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

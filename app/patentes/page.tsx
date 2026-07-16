import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getPatents } from '@/lib/data';

export const revalidate = 300;

export default async function PatentesPage() {
  const patents = await getPatents();

  return (
    <>
      <Nav active="/patentes" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">🎖️ Patentes</h1>
          <p className="page-sub">Títulos concedidos automaticamente por resets e level</p>
        </div>
      </div>

      <div className="wrap page-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {patents.map((p) => (
            <Frame key={p.id} glow="crimson" hoverable style={{ padding: 20 }}>
              <div style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 19, color: 'var(--gold)', marginBottom: 10 }}>
                {p.title}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, color: 'var(--bone-dim)' }}>
                <span>Resets necessários: <b style={{ color: 'var(--bone)' }}>{p.resets.toLocaleString('pt-BR')}</b></span>
                <span>Level: <b style={{ color: 'var(--bone)' }}>{p.levels}</b></span>
                {p.masterLevels > 0 && <span>Master Level: <b style={{ color: 'var(--bone)' }}>{p.masterLevels}</b></span>}
                {p.masterResets > 0 && <span>Master Resets: <b style={{ color: 'var(--bone)' }}>{p.masterResets}</b></span>}
              </div>
              <code className="cmd-code mono" style={{ display: 'inline-block', marginTop: 12 }}>{p.command}</code>
            </Frame>
          ))}
        </div>

        {patents.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhuma patente cadastrada ainda.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getRecords } from '@/lib/data';

export const revalidate = 120;

export default async function HallDaFamaPage() {
  const records = await getRecords();

  return (
    <>
      <Nav active="/hall-da-fama" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">🏛️ Hall da Fama</h1>
          <p className="page-sub">Os recordes que marcaram a história do MuKaBum</p>
        </div>
      </div>

      <div className="wrap page-body" style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {records.map((r) => (
            <Frame key={r.id} glow="gold" hoverable style={{ padding: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--bone-dim)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>{r.type}</div>
                <div style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 20, color: 'var(--gold)' }}>{r.record}</div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--bone-dim)' }}>
                {new Date(r.recordDate).toLocaleDateString('pt-BR')}
              </div>
            </Frame>
          ))}
        </div>

        {records.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhum recorde registrado ainda.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

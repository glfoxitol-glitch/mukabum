import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getEvents } from '@/lib/data';

export const revalidate = 60;

export default async function EventosPage() {
  const events = await getEvents();

  return (
    <>
      <Nav active="/eventos" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">⏱️ Eventos</h1>
          <p className="page-sub">Todos os horários de eventos do MuKaBum</p>
        </div>
      </div>

      <div className="wrap page-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {events.map((e) => (
            <Frame key={e.id} glow={e.featured ? 'ember' : 'gold'} hoverable style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <div style={{ fontWeight: 700, color: 'var(--bone)', fontSize: 16 }}>{e.name}</div>
                {e.featured && <span className="pill" style={{ color: 'var(--ember)', borderColor: 'rgba(255,90,31,.3)', background: 'rgba(255,90,31,.12)' }}>Destaque</span>}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--bone-dim)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.04em' }}>{e.categoryName}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {e.times.map((t, i) => (
                  <span key={i} className="mono" style={{ fontSize: 13, padding: '4px 10px', borderRadius: 3, background: 'rgba(255,255,255,.04)', color: 'var(--gold)' }}>{t}</span>
                ))}
              </div>
            </Frame>
          ))}
        </div>

        {events.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhum evento cadastrado ainda.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getStreamers } from '@/lib/data';

export const revalidate = 60; // status ao vivo muda rápido

export default async function StreamersPage() {
  const streamers = await getStreamers();
  const online = streamers.filter((s) => s.status === 'online');
  const offline = streamers.filter((s) => s.status === 'offline');

  return (
    <>
      <Nav active="/streamers" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">Streamers</h1>
          <p className="page-sub">Acompanhe quem tá ao vivo agora jogando MuKaBum</p>
        </div>
      </div>

      <div className="wrap page-body">
        {online.length > 0 && (
          <>
            <div className="sec-label"><div className="bar"></div><h2 className="rune">🔴 Ao Vivo Agora</h2><div className="rule"></div><span className="diamond"></span></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16, marginBottom: 32 }}>
              {online.map((s) => (
                <a href={s.link} target="_blank" rel="noreferrer" key={s.id} style={{ textDecoration: 'none' }}>
                  <Frame glow="crimson" hoverable style={{ padding: 18, textAlign: 'center' }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>📺</div>
                    <div style={{ fontWeight: 700, color: 'var(--bone)', marginBottom: 4 }}>{s.account}</div>
                    <div style={{ fontSize: 12, color: 'var(--bone-dim)', marginBottom: 8 }}>twitch.tv/{s.twitch}</div>
                    <span className="pill" style={{ color: '#f87171', borderColor: 'rgba(248,113,113,.3)', background: 'rgba(248,113,113,.12)' }}>● AO VIVO</span>
                  </Frame>
                </a>
              ))}
            </div>
          </>
        )}

        <div className="sec-label"><div className="bar"></div><h2 className="rune">Todos os Streamers</h2><div className="rule"></div><span className="diamond"></span></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {offline.map((s) => (
            <a href={s.link} target="_blank" rel="noreferrer" key={s.id} style={{ textDecoration: 'none' }}>
              <Frame glow="gold" hoverable style={{ padding: 18, textAlign: 'center', opacity: 0.7 }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>📺</div>
                <div style={{ fontWeight: 700, color: 'var(--bone)', marginBottom: 4 }}>{s.account}</div>
                <div style={{ fontSize: 12, color: 'var(--bone-dim)', marginBottom: 8 }}>twitch.tv/{s.twitch}</div>
                <span className="pill pill-off">Offline</span>
              </Frame>
            </a>
          ))}
        </div>

        {streamers.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhum streamer cadastrado ainda.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

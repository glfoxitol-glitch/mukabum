import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getAchievements } from '@/lib/data';
import { getSession } from '@/lib/session';

export const revalidate = 300;

export default async function ConquistasPage() {
  const [achievements, session] = await Promise.all([getAchievements(), getSession()]);

  return (
    <>
      <Nav active="/conquistas" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">🏆 Conquistas</h1>
          <p className="page-sub">Todos os títulos disponíveis pra desbloquear no MuKaBum</p>
        </div>
      </div>

      <div className="wrap page-body">
        {!session && (
          <div style={{ background: 'rgba(232,184,75,.08)', border: '1px solid rgba(232,184,75,.25)', borderRadius: 4, padding: 14, marginBottom: 20, fontSize: 13, color: 'var(--gold)' }}>
            💡 <a href="/login" style={{ color: 'var(--gold)', fontWeight: 700 }}>Entre na sua conta</a> pra ver seu progresso pessoal em cada conquista.
          </div>
        )}
        {session && (
          <div style={{ marginBottom: 20 }}>
            <a href="/minha-conta/conquistas" className="dl-btn">Ver meu progresso →</a>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
          {achievements.map((a) => (
            <Frame key={a.id} glow="gold" hoverable style={{ padding: 18, textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>🏆</div>
              <div style={{ fontWeight: 700, color: 'var(--bone)', marginBottom: 4 }}>{a.name}</div>
              <div style={{ fontSize: 12, color: 'var(--bone-dim)' }}>{a.description}</div>
            </Frame>
          ))}
        </div>
      </div>
      <Footer />
    </>
  );
}

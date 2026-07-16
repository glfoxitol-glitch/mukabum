import { redirect } from 'next/navigation';
import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import Frame from '../../components/Frame';
import { getSession } from '@/lib/session';
import { getAchievements, getMyAchievements } from '@/lib/data';

export default async function MinhasConquistasPage() {
  const session = await getSession();
  if (!session) redirect('/login');
  const [achievements, mine] = await Promise.all([getAchievements(), getMyAchievements(session.username)]);

  return (
    <>
      <Nav active="/minha-conta" />
      <div className="wrap page-body" style={{ paddingTop: 24 }}>
        <a href="/minha-conta" className="back-link" style={{ marginBottom: 16, display: 'inline-block' }}>← Minha Conta</a>
        <h1 style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 26, color: 'var(--gold)', marginBottom: 4 }}>🏆 Minhas Conquistas</h1>
        <p style={{ color: 'var(--bone-dim)', fontSize: 13.5, marginBottom: 20 }}>
          {mine.length} de {achievements.length} desbloqueadas
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
          {achievements.map((a) => {
            const unlocked = mine.includes(a.id);
            return (
              <Frame key={a.id} glow={unlocked ? 'gold' : 'ember'} style={{ padding: 18, textAlign: 'center', opacity: unlocked ? 1 : 0.5 }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>{unlocked ? '🏆' : '🔒'}</div>
                <div style={{ fontWeight: 700, color: 'var(--bone)', marginBottom: 4 }}>{a.name}</div>
                <div style={{ fontSize: 12, color: 'var(--bone-dim)' }}>{a.description}</div>
              </Frame>
            );
          })}
        </div>
      </div>
      <Footer />
    </>
  );
}

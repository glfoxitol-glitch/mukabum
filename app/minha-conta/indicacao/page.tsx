import { redirect } from 'next/navigation';
import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import Frame from '../../components/Frame';
import { getSession } from '@/lib/session';
import { getIndicationGoals, getMyIndicationCount } from '@/lib/data';

export default async function IndicacaoPage() {
  const session = await getSession();
  if (!session) redirect('/login');
  const [goals, count] = await Promise.all([getIndicationGoals(), getMyIndicationCount(session.username)]);

  return (
    <>
      <Nav active="/minha-conta" />
      <div className="wrap page-body" style={{ paddingTop: 24, maxWidth: 700, margin: '0 auto' }}>
        <a href="/minha-conta" className="back-link" style={{ marginBottom: 16, display: 'inline-block' }}>← Minha Conta</a>
        <h1 style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 26, color: 'var(--gold)', marginBottom: 8 }}>🔗 Indicação de Amigos</h1>
        <p style={{ color: 'var(--bone-dim)', fontSize: 13.5, marginBottom: 20 }}>
          Compartilhe seu link e ganhe recompensas por cada amigo que se cadastrar.
        </p>

        <Frame glow="gold" style={{ padding: 20, marginBottom: 20 }}>
          <div style={{ fontSize: 12, color: 'var(--bone-dim)', marginBottom: 6 }}>Seu link de indicação</div>
          <div className="mono" style={{ fontSize: 13, color: 'var(--gold)', wordBreak: 'break-all' }}>
            https://mukabum.com/cadastro?ref={session.username}
          </div>
          <div style={{ marginTop: 12, fontSize: 13, color: 'var(--bone)' }}>
            Amigos indicados até agora: <b className="mono" style={{ color: 'var(--gold)' }}>{count}</b>
          </div>
        </Frame>

        <div style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 17, color: 'var(--gold)', marginBottom: 12 }}>Metas</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {goals.map((g) => (
            <Frame key={g.id} glow={count >= g.goal ? 'gold' : 'ember'} style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13.5, color: 'var(--bone)' }}>{g.goal} indicações</span>
              <span className="mono" style={{ color: 'var(--gold)', fontWeight: 700 }}>{g.amount} {g.coin}</span>
            </Frame>
          ))}
        </div>
      </div>
      <Footer />
    </>
  );
}

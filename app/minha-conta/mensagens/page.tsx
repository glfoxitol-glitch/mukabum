import { redirect } from 'next/navigation';
import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import Frame from '../../components/Frame';
import { getSession } from '@/lib/session';
import { getMyMessages } from '@/lib/data';

export default async function MensagensPage() {
  const session = await getSession();
  if (!session) redirect('/login');
  const messages = await getMyMessages(session.username);

  return (
    <>
      <Nav active="/minha-conta" />
      <div className="wrap page-body" style={{ paddingTop: 24, maxWidth: 700, margin: '0 auto' }}>
        <a href="/minha-conta" className="back-link" style={{ marginBottom: 16, display: 'inline-block' }}>← Minha Conta</a>
        <h1 style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 26, color: 'var(--gold)', marginBottom: 20 }}>✉️ Mensagens</h1>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {messages.map((m) => (
            <Frame key={m.id} glow="ember" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontWeight: 700, color: 'var(--bone)' }}>{m.title}</span>
                <span style={{ fontSize: 11, color: 'var(--bone-dim)' }}>{new Date(m.createDate).toLocaleDateString('pt-BR')}</span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--bone-dim)', margin: 0 }}>{m.message}</p>
            </Frame>
          ))}
          {messages.length === 0 && <p style={{ color: 'var(--bone-dim)', fontSize: 13 }}>Nenhuma mensagem recebida ainda.</p>}
        </div>
      </div>
      <Footer />
    </>
  );
}

import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import PollWidget from '../components/PollWidget';
import { getActivePoll } from '@/lib/data';

export const revalidate = 30;

export default async function EnquetesPage() {
  const poll = await getActivePoll();

  return (
    <>
      <Nav active="/enquetes" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">📊 Enquete</h1>
          <p className="page-sub">Sua opinião ajuda a moldar o MuKaBum</p>
        </div>
      </div>

      <div className="wrap page-body" style={{ maxWidth: 560, margin: '0 auto' }}>
        {poll ? (
          <Frame glow="arcane" style={{ padding: 24 }}>
            <div style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 19, color: 'var(--gold)', marginBottom: 18 }}>
              {poll.title}
            </div>
            <PollWidget poll={poll} />
          </Frame>
        ) : (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhuma enquete ativa no momento.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

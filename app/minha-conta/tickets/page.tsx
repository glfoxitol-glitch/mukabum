import { redirect } from 'next/navigation';
import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import Frame from '../../components/Frame';
import TicketList from '../../components/TicketList';
import { getSession } from '@/lib/session';
import { getMyTickets } from '@/lib/data';

export default async function TicketsPage() {
  const session = await getSession();
  if (!session) redirect('/login');
  const tickets = await getMyTickets(session.username);

  return (
    <>
      <Nav active="/minha-conta" />
      <div className="wrap page-body" style={{ paddingTop: 24, maxWidth: 700, margin: '0 auto' }}>
        <a href="/minha-conta" className="back-link" style={{ marginBottom: 16, display: 'inline-block' }}>← Minha Conta</a>
        <h1 style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 26, color: 'var(--gold)', marginBottom: 20 }}>🎫 Meus Tickets</h1>
        <Frame glow="ember" style={{ padding: 20 }}>
          <TicketList initialTickets={tickets} />
        </Frame>
      </div>
      <Footer />
    </>
  );
}

import { redirect } from 'next/navigation';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import DashboardClient from '../components/DashboardClient';
import { getSession } from '@/lib/session';
import {
  getMyMessages, getMyTickets, getAchievements, getMyAchievements,
  getIndicationGoals, getMyIndicationCount,
  getMyCharacters, getMyTransactions,
} from '@/lib/data';

export default async function MinhaContaPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  const [messages, tickets, achievements, myAchievements, indicationGoals, indicationCount, characters, transactions] =
    await Promise.all([
      getMyMessages(session.username),
      getMyTickets(session.username),
      getAchievements(),
      getMyAchievements(session.username),
      getIndicationGoals(),
      getMyIndicationCount(session.username),
      getMyCharacters(session.username),
      getMyTransactions(session.username),
    ]);

  return (
    <>
      <Nav active="/minha-conta" />
      <div className="page-hero" style={{ minHeight: 120 }}>
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner" style={{ paddingTop: 32, paddingBottom: 20 }}>
          <h1 className="page-title" style={{ fontSize: 26 }}>👤 {session.username}</h1>
          <p className="page-sub">Painel da sua conta MuKaBum</p>
        </div>
      </div>
      <div className="wrap page-body">
        <DashboardClient
          username={session.username}
          messages={messages}
          tickets={tickets}
          achievements={achievements}
          myAchievements={myAchievements}
          indicationCount={indicationCount}
          indicationGoals={indicationGoals}
          characters={characters}
          transactions={transactions}
        />
      </div>
      <Footer />
    </>
  );
}

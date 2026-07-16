import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import RankingsTabs from '../components/RankingsTabs';
import { getTopResets, getTopPvP, getTopGuilds, getTopDonors, getServerStats } from '@/lib/data';

export const revalidate = 30;

export default async function RankingsPage() {
  const [resets, pvp, guilds, donors, stats] = await Promise.all([
    getTopResets(50),
    getTopPvP(50),
    getTopGuilds(50),
    getTopDonors(50),
    getServerStats(),
  ]);

  return (
    <>
      <Nav active="/rankings" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">👑 Rankings</h1>
          <p className="page-sub">Top jogadores do servidor · atualiza a cada 30s</p>
        </div>
      </div>

      <div className="wrap page-body">
        <RankingsTabs
          resets={resets}
          pvp={pvp}
          guilds={guilds}
          donors={donors}
          totalAccounts={stats.totalAccounts}
        />
      </div>
      <Footer />
    </>
  );
}

import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import BugTrackerList from '../components/BugTrackerList';
import { getBugReports } from '@/lib/data';

export const revalidate = 30;

export default async function BugsPage() {
  const bugs = await getBugReports(30);

  return (
    <>
      <Nav active="/bugs" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">🐛 Bug Tracker</h1>
          <p className="page-sub">Reporte problemas e acompanhe o que já foi corrigido</p>
        </div>
      </div>

      <div className="wrap page-body" style={{ maxWidth: 800, margin: '0 auto' }}>
        <Frame glow="ember" style={{ padding: 20 }}>
          <BugTrackerList initialBugs={bugs} />
        </Frame>
      </div>
      <Footer />
    </>
  );
}

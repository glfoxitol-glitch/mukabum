import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import Frame from '../../components/Frame';
import { getBossKills } from '@/lib/data';

export const revalidate = 30;

export default async function BossKillsRankingPage() {
  const rows = await getBossKills(20);

  return (
    <>
      <Nav active="/rankings" />

      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">💀 Ranking Boss Kills</h1>
          <p className="page-sub">Os maiores caçadores de boss do servidor · atualiza a cada 30s</p>
        </div>
      </div>

      <div className="wrap page-body">
        <Frame glow="crimson">
          <div style={{ padding: 20, overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Player</th>
                  <th>Boss</th>
                  <th className="center">Kills</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.pos}>
                    <td>{r.pos}</td>
                    <td style={{ color: 'var(--bone)', fontWeight: 600 }}>{r.player}</td>
                    <td>{r.boss}</td>
                    <td className="center mono" style={{ color: 'var(--gold)', fontWeight: 700 }}>
                      {r.kills.toLocaleString('pt-BR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Frame>
      </div>

      <Footer />
    </>
  );
}

import Nav from '../components/Nav';
import Footer from '../components/Footer';
import RankingClient from './RankingClient';
import type { Ranking3DPlayer } from '@/app/api/ranking/3d/route';

export const revalidate = 30;

async function getRanking3D(): Promise<Ranking3DPlayer[]> {
  const base = process.env.SITE_URL || 'http://localhost:3000';
  try {
    const res = await fetch(`${base}/api/ranking/3d`, { next: { revalidate: 30 } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.players ?? [];
  } catch (err) {
    console.warn('[ranking] falha ao buscar /api/ranking/3d —', (err as Error).message);
    return [];
  }
}

export default async function Ranking3DPage() {
  const players = await getRanking3D();

  return (
    <>
      <Nav active="/ranking" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">🧙 Ranking 3D</h1>
          <p className="page-sub">Veja os personagens do topo do ranking em 3D — clique num jogador na lista</p>
        </div>
      </div>

      <div className="wrap page-body">
        <RankingClient players={players} />
      </div>
      <Footer />
    </>
  );
}
// Deploy test

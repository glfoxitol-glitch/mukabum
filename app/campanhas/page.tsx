import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getCampaigns } from '@/lib/data';

export const revalidate = 60;

const GLOWS = ['gold', 'ember', 'crimson', 'arcane'] as const;

export default async function CampanhasPage() {
  const campaigns = await getCampaigns();

  return (
    <>
      <Nav active="/campanhas" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">Campanhas</h1>
          <p className="page-sub">Doe e ganhe recompensas exclusivas</p>
        </div>
      </div>

      <div className="wrap page-body" style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div className="camp-grid">
          {campaigns.map((c, i) => (
            <Frame key={c.id} glow={GLOWS[i % GLOWS.length]}>
              <div className="camp-top">
                <div className="camp-head">
                  <span className="camp-title">{c.title}</span>
                  <span className="camp-badge mono">{daysLeft(c.endDate)}</span>
                </div>
                <p className="camp-desc">
                  {c.description}
                  {'\n\n'}OBS: A campanha é um brinde, ela não define o valor do item!
                </p>
                <div className="camp-meta mono">
                  <span>Início: {formatDate(c.startDate)}</span>
                  <span>Fim: {formatDate(c.endDate)}</span>
                  <span>Meta: R$ {c.goalValue}</span>
                </div>
                <div className="camp-login"><p>Faça login para acompanhar seu progresso e resgatar recompensas</p></div>
              </div>
              <div className="camp-rewards">
                <div className="camp-rewards-title">Itens da recompensa:</div>
                <div className="reward-grid">
                  {c.rewards.map((r, j) => (
                    <div className="reward-item" key={j}>
                      <div className="reward-icon">📦</div>
                      <div>
                        <span className="reward-name">{r.name}</span>
                        {r.quantity > 1 && <span className="reward-qty">x{r.quantity}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Frame>
          ))}
        </div>

        {campaigns.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>
            Nenhuma campanha ativa no momento.
          </p>
        )}
      </div>
      <Footer />
    </>
  );
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('pt-BR');
  } catch {
    return iso;
  }
}

function daysLeft(iso: string) {
  try {
    const diff = new Date(iso).getTime() - Date.now();
    const days = Math.max(0, Math.floor(diff / 86400000));
    const hours = Math.max(0, Math.floor((diff % 86400000) / 3600000));
    return `${days}d ${hours}h restantes`;
  } catch {
    return '';
  }
}

import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import DemoActionButton from '../components/DemoActionButton';
import { getAuctionItems } from '@/lib/data';

export const revalidate = 30;

export default async function LeilaoPage() {
  const items = await getAuctionItems();

  return (
    <>
      <Nav active="/leilao" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">🔨 Leilão</h1>
          <p className="page-sub">Dê seu lance nos itens mais raros do servidor</p>
        </div>
      </div>

      <div className="wrap page-body">
        <div style={{ background: 'rgba(232,184,75,.08)', border: '1px solid rgba(232,184,75,.25)', borderRadius: 4, padding: 14, marginBottom: 24, fontSize: 13, color: 'var(--gold)' }}>
          🔧 Modo demonstração — lances visíveis, mas dar lance ainda não está conectado.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {items.map((item) => (
            <Frame key={item.id} glow="crimson" hoverable style={{ padding: 18 }}>
              <div style={{ fontWeight: 700, color: 'var(--bone)', marginBottom: 10 }}>{item.itemName}</div>
              <div style={{ fontSize: 12, color: 'var(--bone-dim)', marginBottom: 4 }}>Lance inicial: {item.initialBid} Creditos</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--gold)', marginBottom: 4 }}>
                {item.bestBid ? `${item.bestBid} Creditos` : 'Sem lances ainda'}
              </div>
              {item.bestBidAccount && <div style={{ fontSize: 11.5, color: 'var(--bone-dim)', marginBottom: 12 }}>Maior lance: {item.bestBidAccount}</div>}
              <div style={{ fontSize: 11, color: 'var(--bone-dim)', marginBottom: 12 }}>Encerra em {new Date(item.endDate).toLocaleDateString('pt-BR')}</div>
              <DemoActionButton label="Dar Lance" />
            </Frame>
          ))}
        </div>

        {items.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhum leilão ativo no momento.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

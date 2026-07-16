import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getAccountListings } from '@/lib/data';

export const revalidate = 60;

export default async function MercadoContasPage() {
  const listings = await getAccountListings();

  return (
    <>
      <Nav active="/mercado-contas" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">Mercado de Contas</h1>
          <p className="page-sub">Compra e venda de contas entre jogadores</p>
        </div>
      </div>

      <div className="wrap page-body" style={{ maxWidth: 800, margin: '0 auto' }}>
        <div style={{ background: 'rgba(248,113,113,.08)', border: '1px solid rgba(248,113,113,.25)', borderRadius: 4, padding: 14, marginBottom: 24, fontSize: 13, color: '#f87171' }}>
          🔧 Modo demonstração — essa é uma negociação entre jogadores com PIX real,
          então o MuKaBum não processa o pagamento diretamente. Quando ativado, o
          contato acontece fora do site (Discord/WhatsApp) e o site só lista o anúncio.
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {listings.map((l) => (
            <Frame key={l.id} glow="gold" hoverable style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--bone)' }}>{l.account}</div>
                <div style={{ fontSize: 12, color: 'var(--bone-dim)' }}>{l.contact}</div>
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--gold)' }}>R$ {l.price.toFixed(2)}</div>
            </Frame>
          ))}
        </div>

        {listings.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhuma conta à venda no momento.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

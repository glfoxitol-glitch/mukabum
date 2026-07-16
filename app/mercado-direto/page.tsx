import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getDirectMarketItems } from '@/lib/data';

export const revalidate = 30;

export default async function MercadoDiretoPage() {
  const items = await getDirectMarketItems(20);

  return (
    <>
      <Nav active="/mercado-direto" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">Mercado Direto</h1>
          <p className="page-sub">Vendas diretas entre jogadores específicos</p>
        </div>
      </div>

      <div className="wrap page-body" style={{ maxWidth: 800, margin: '0 auto' }}>
        <div style={{ background: 'rgba(232,184,75,.08)', border: '1px solid rgba(232,184,75,.25)', borderRadius: 4, padding: 14, marginBottom: 24, fontSize: 13, color: 'var(--gold)' }}>
          🔧 Modo demonstração — listagem visível, mas a confirmação de compra ainda não está conectada.
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map((item) => (
            <Frame key={item.id} glow="crimson" hoverable style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--bone)' }}>{item.itemName}</div>
                <div style={{ fontSize: 12, color: 'var(--bone-dim)' }}>De {item.account} para {item.target}</div>
              </div>
              <div className="mono" style={{ color: 'var(--gold)', fontWeight: 700 }}>{item.price} Creditos</div>
            </Frame>
          ))}
        </div>

        {items.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhuma venda direta pendente.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

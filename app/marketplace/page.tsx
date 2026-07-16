import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getMarketplaceItems } from '@/lib/data';

export const revalidate = 15; // marketplace muda rápido, atualiza mais seguido

export default async function MarketplacePage() {
  const items = await getMarketplaceItems(24);

  return (
    <>
      <Nav active="/marketplace" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">Marketplace</h1>
          <p className="page-sub">Encontre e compre itens de outros jogadores</p>
        </div>
      </div>

      <div className="wrap page-body">
        <div className="results-row">
          <span>{items.length} itens encontrados</span>
          <span style={{ fontSize: 11, color: 'var(--bone-dim)' }}>Atualiza a cada 15s</span>
        </div>

        <div className="item-grid">
          {items.map((item) => (
            <Frame key={item.id} className="item-card" glow="ember">
              <div className="item-img">🗡️</div>
              <div className="item-name">{item.name}</div>
              {item.itemOption && (
                <div className="item-tags"><span className="tag tag-exc">{item.itemOption}</span></div>
              )}
              <div className="item-spacer"></div>
              <div className="item-price-row">
                <span className="item-price mono price-wc">{item.price}</span>
                <span className="item-currency price-wc">{item.coin}</span>
              </div>
              <button className="buy-btn">Comprar</button>
              <div className="item-tooltip">
                <div className="tt-name">{item.name}</div>
                {item.level && <div className="tt-stat">Level requerido: {item.level}</div>}
                <div className="tt-price mono">{item.price} {item.coin}</div>
              </div>
            </Frame>
          ))}
        </div>

        {items.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>
            Nenhum item à venda no momento.
          </p>
        )}
      </div>
      <Footer />
    </>
  );
}

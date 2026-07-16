import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getShopItems, getShopCategories } from '@/lib/data';

export const revalidate = 60;

export default async function LojaPage() {
  const [items, categories] = await Promise.all([getShopItems(24), getShopCategories()]);

  return (
    <>
      <Nav active="/loja" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">Loja</h1>
          <p className="page-sub">Adquira itens para o seu personagem</p>
        </div>
      </div>

      <div className="wrap page-body">
        {categories.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            <span className="tag tag-luck" style={{ padding: '6px 14px', fontSize: 12 }}>Todas</span>
            {categories.map((c) => (
              <span key={c.id} className="tag tag-exc" style={{ padding: '6px 14px', fontSize: 12, cursor: 'pointer' }}>
                {c.icon ? `${c.icon} ` : ''}{c.name}
              </span>
            ))}
          </div>
        )}

        <div className="results-row">
          <span>{items.length} itens encontrados</span>
        </div>

        <div className="item-grid">
          {items.map((item) => (
            <Frame key={item.id} className="item-card" glow="gold">
              <div className="item-img">🎁</div>
              <div className="item-name">{item.name}</div>
              <div className="item-spacer"></div>
              <div className="item-price-row">
                <span className="item-price mono price-wc">{item.price}</span>
                <span className="item-currency price-wc">{item.coin}</span>
              </div>
              <button className="buy-btn">Comprar</button>
            </Frame>
          ))}
        </div>

        {items.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>
            Nenhum item cadastrado na loja no momento.
          </p>
        )}
      </div>
      <Footer />
    </>
  );
}

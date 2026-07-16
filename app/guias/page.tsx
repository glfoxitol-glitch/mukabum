import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import GuideVoteButtons from '../components/GuideVoteButtons';
import { getGuides, getGuideCategories } from '@/lib/data';

export const revalidate = 60;

export default async function GuiasPage() {
  const [guides, categories] = await Promise.all([getGuides(20), getGuideCategories()]);
  const first = guides[0];

  return (
    <>
      <Nav active="/guias" />
      <div className="wrap page-body" style={{ paddingTop: 24 }}>
        <div className="split-layout" style={{ alignItems: 'flex-start' }}>
          <Frame glow="gold" className="side-panel">
            <div className="side-head"><span className="side-title">Guias</span></div>

            {categories.length > 1 && (
              <div style={{ padding: '0 10px 8px', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {categories.map((c) => (
                  <span key={c.id} className="tag tag-exc" style={{ cursor: 'pointer' }}>{c.name}</span>
                ))}
              </div>
            )}

            <div className="side-list">
              {guides.map((g, i) => (
                <button className={`side-item ${i === 0 ? 'active' : ''}`} key={g.id}>
                  <div className="thumb">📦</div>
                  <div>
                    <div className="side-item-title">{g.title}</div>
                    <div className="side-item-date">👍 {g.up} · 👎 {g.down}</div>
                  </div>
                </button>
              ))}
            </div>
          </Frame>

          <Frame glow="ember">
            <div className="article-head">
              <div>
                <div className="article-title">{first?.title ?? 'Nenhum guia publicado ainda'}</div>
                <p className="article-sub">Confira os detalhes desse guia do MuKaBum</p>
                <div className="article-meta"><span>👤 Equipe MuKaBum</span></div>
              </div>
              <button className="dl-btn" style={{ flexShrink: 0 }}>🔗 Compartilhar</button>
            </div>
            <div className="article-body">
              <p>
                O conteúdo completo deste guia vem da tabela <code>mw_guides</code> assim que o
                Hermes conectar o banco. Publique o texto do guia pelo painel administrativo do
                Morpheus (ou direto no banco) que ele aparece aqui automaticamente.
              </p>
              {first && <GuideVoteButtons guideId={first.id} initialUp={first.up} initialDown={first.down} />}
            </div>
          </Frame>
        </div>
      </div>
      <Footer />
    </>
  );
}

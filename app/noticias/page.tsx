import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import CommentSection from '../components/CommentSection';
import { getNews, getComments } from '@/lib/data';

export const revalidate = 60;

export default async function NoticiasPage() {
  const news = await getNews(20);
  const first = news[0];
  const comments = first ? await getComments(first.id) : [];

  return (
    <>
      <Nav active="/noticias" />
      <div className="wrap page-body" style={{ paddingTop: 24 }}>
        <div className="split-layout" style={{ alignItems: 'flex-start' }}>
          <Frame glow="gold" className="side-panel">
            <div className="side-head"><span className="side-title">Notícias</span></div>
            <div className="side-list">
              {news.map((n, i) => (
                <button className={`side-item ${i === 0 ? 'active' : ''}`} key={n.id}>
                  <div className="thumb">🔥</div>
                  <div>
                    <div className="side-item-title">{n.title}</div>
                    <div className="side-item-date">{formatDate(n.createDate)}</div>
                  </div>
                </button>
              ))}
            </div>
          </Frame>

          <Frame glow="ember">
            <div className="article-head">
              <div>
                <div className="article-title">{first?.title ?? 'Nenhuma notícia publicada ainda'}</div>
                <div className="article-meta"><span>👤 Equipe MuKaBum</span><span>•</span><span>🗓️ {formatDate(first?.createDate)}</span></div>
              </div>
              <button className="dl-btn" style={{ flexShrink: 0 }}>🔗 Compartilhar</button>
            </div>
            <div className="article-hero-img">🔥</div>
            <div className="article-body">
              {first?.body ? (
                <div dangerouslySetInnerHTML={{ __html: first.body }} />
              ) : (
                <p>Nenhuma notícia publicada ainda.</p>
              )}
            </div>
            <div className="article-foot">
              <a href="/" className="back-link">← Voltar para Home</a>
              <button className="dl-btn">🔗 Compartilhar</button>
            </div>
            {first && <CommentSection postId={first.id} initialComments={comments} />}
          </Frame>
        </div>
      </div>
      <Footer />
    </>
  );
}

function formatDate(iso?: string) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return iso;
  }
}

import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getVideos } from '@/lib/data';

export const revalidate = 120;

function toEmbedUrl(url: string): string {
  const match = url.match(/(?:youtu\.be\/|v=)([a-zA-Z0-9_-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : url;
}

export default async function VideosPage() {
  const videos = await getVideos(20);

  return (
    <>
      <Nav active="/videos" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">Vídeos</h1>
          <p className="page-sub">Trailers, eventos e conteúdo do MuKaBum</p>
        </div>
      </div>

      <div className="wrap page-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {videos.map((v) => (
            <Frame key={v.id} glow="ember" style={{ padding: 14 }}>
              <div style={{ position: 'relative', width: '100%', paddingTop: '56.25%', borderRadius: 4, overflow: 'hidden', marginBottom: 12 }}>
                <iframe
                  src={toEmbedUrl(v.url)}
                  title={v.title}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
                  allowFullScreen
                />
              </div>
              <div style={{ fontWeight: 700, color: 'var(--bone)', fontSize: 14.5, marginBottom: 4 }}>{v.title}</div>
              <div style={{ fontSize: 12.5, color: 'var(--bone-dim)' }}>{v.description}</div>
            </Frame>
          ))}
        </div>

        {videos.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhum vídeo publicado ainda.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

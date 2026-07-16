import Nav from '../components/Nav';
import Footer from '../components/Footer';
import { getItemCatalog } from '@/lib/data';

export const revalidate = 300;

export default async function ItensPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const items = await getItemCatalog(q ?? '', 60);

  return (
    <>
      <Nav active="/itens" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">📖 Catálogo de Itens</h1>
          <p className="page-sub">Consulte requisitos e atributos de todos os itens do MuKaBum</p>
        </div>
      </div>

      <div className="wrap page-body">
        <form method="get" style={{ marginBottom: 20 }}>
          <input className="field" type="text" name="q" defaultValue={q} placeholder="Buscar item pelo nome..." style={{ width: '100%', maxWidth: 400 }} />
        </form>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table" style={{ minWidth: 640 }}>
            <thead>
              <tr>
                <th>Item</th>
                <th className="center">Level</th>
                <th className="center">Força</th>
                <th className="center">Agilidade</th>
                <th className="center">Defesa</th>
                <th className="center">Dano</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td style={{ color: 'var(--bone)', fontWeight: 600 }}>{item.name}</td>
                  <td className="center mono">{item.reqLevel}</td>
                  <td className="center mono">{item.reqStrength}</td>
                  <td className="center mono">{item.reqAgility}</td>
                  <td className="center mono">{item.defense ?? '—'}</td>
                  <td className="center mono">{item.minDamage ? `${item.minDamage}-${item.maxDamage}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {items.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhum item encontrado.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

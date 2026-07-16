import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import DemoActionButton from '../components/DemoActionButton';
import { getWorkshopRules } from '@/lib/data';

export const revalidate = 300;

export default async function WorkshopPage() {
  const rules = await getWorkshopRules();

  return (
    <>
      <Nav active="/workshop" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">🛠️ Oficina de Itens</h1>
          <p className="page-sub">Ajuste level, opções e excelentes dos seus itens</p>
        </div>
      </div>

      <div className="wrap page-body">
        <div style={{ background: 'rgba(232,184,75,.08)', border: '1px solid rgba(232,184,75,.25)', borderRadius: 4, padding: 14, marginBottom: 24, fontSize: 13, color: 'var(--gold)' }}>
          🔧 Modo demonstração — regras visíveis, mas a modificação de item ainda não está conectada.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {rules.map((r) => (
            <Frame key={r.id} glow="arcane" hoverable style={{ padding: 18 }}>
              <div style={{ fontWeight: 700, color: 'var(--bone)', marginBottom: 10 }}>{r.name}</div>
              <div style={{ fontSize: 12.5, color: 'var(--bone-dim)', marginBottom: 4 }}>Level máximo: <b style={{ color: 'var(--bone)' }}>{r.maxLevel}</b></div>
              <div style={{ fontSize: 12.5, color: 'var(--bone-dim)', marginBottom: 4 }}>Opções máximas: <b style={{ color: 'var(--bone)' }}>{r.maxOption}</b></div>
              <div style={{ fontSize: 12.5, color: 'var(--bone-dim)', marginBottom: 12 }}>Permite Ancient: <b style={{ color: r.allowAncient ? '#4ade80' : '#f87171' }}>{r.allowAncient ? 'Sim' : 'Não'}</b></div>
              <DemoActionButton label="Modificar Item" />
            </Frame>
          ))}
        </div>

        {rules.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--bone-dim)', padding: '40px 0' }}>Nenhuma regra cadastrada ainda.</p>
        )}
      </div>
      <Footer />
    </>
  );
}

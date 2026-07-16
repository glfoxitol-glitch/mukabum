import { redirect } from 'next/navigation';
import Link from 'next/link';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getSession } from '@/lib/session';
import { getBalance, getBalanceLog } from '@/lib/balance';

const TYPE_LABEL: Record<string, string> = {
  compra_pacote: 'Compra de pacote',
  saque: 'Saque',
  estorno_saque: 'Estorno de saque',
  ajuste_admin: 'Ajuste administrativo',
};

export default async function SaldoPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  const [balance, log] = await Promise.all([
    getBalance(session.username),
    getBalanceLog(session.username),
  ]);

  return (
    <>
      <Nav active="/saldo" />
      <div className="page-hero" style={{ minHeight: 120 }}>
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner" style={{ paddingTop: 32, paddingBottom: 20 }}>
          <h1 className="page-title" style={{ fontSize: 26 }}>💰 Meu Saldo</h1>
          <p className="page-sub">Saldo sacável e histórico de movimentações</p>
        </div>
      </div>

      <div className="wrap page-body">
        <Frame glow="gold" style={{ padding: 24, marginBottom: 24, textAlign: 'center' }}>
          <div style={{ fontSize: 13, color: 'var(--bone-dim)', marginBottom: 6 }}>Saldo disponível</div>
          <div style={{ fontSize: 34, fontWeight: 800, color: 'var(--gold)' }}>R$ {balance.toFixed(2)}</div>
          <Link
            href="/saque"
            className="buy-btn"
            style={{ display: 'inline-block', width: 'auto', padding: '10px 24px', marginTop: 16, textDecoration: 'none' }}
          >
            Solicitar saque
          </Link>
        </Frame>

        <Frame glow="ember" style={{ padding: 20 }}>
          <div style={{ fontWeight: 700, color: 'var(--bone)', fontSize: 15, marginBottom: 14 }}>
            Histórico de movimentações
          </div>
          {log.length === 0 && (
            <p style={{ color: 'var(--bone-dim)', fontSize: 13 }}>Nenhuma movimentação ainda.</p>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {log.map((entry) => (
              <div
                key={entry.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 0',
                  borderBottom: '1px solid rgba(255,255,255,.06)',
                }}
              >
                <div>
                  <div style={{ color: 'var(--bone)', fontSize: 13 }}>{TYPE_LABEL[entry.type] || entry.type}</div>
                  <div style={{ color: 'var(--bone-dim)', fontSize: 11 }}>{entry.description}</div>
                </div>
                <div style={{ fontWeight: 700, color: entry.amount >= 0 ? '#4ade80' : 'var(--crimson)' }}>
                  {entry.amount >= 0 ? '+' : ''}R$ {entry.amount.toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </Frame>
      </div>
      <Footer />
    </>
  );
}

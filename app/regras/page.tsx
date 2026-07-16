export default function RegrasPage() {
  return (
    <div className="wrap" style={{ paddingTop: 100, paddingBottom: 60 }}>
      <div className="sec-label"><div className="bar"></div><h2 className="rune">Regras do Servidor</h2><div className="rule"></div><span className="diamond"></span></div>
      <div style={{ maxWidth: 800, margin: '30px auto 0', background: 'var(--iron)', border: '1px solid var(--iron-3)', borderRadius: 8, padding: 30 }}>
        <h3 style={{ color: 'var(--gold)', fontSize: 18, marginBottom: 16 }}>📜 Regras Gerais</h3>
        <div style={{ color: 'var(--bone)', fontSize: 14, lineHeight: 1.8 }}>
          <p><strong style={{ color: 'var(--ember)' }}>1.</strong> Respeito entre jogadores é obrigatório. Ofensas e preconceito não serão tolerados.</p>
          <p><strong style={{ color: 'var(--ember)' }}>2.</strong> O uso de bots ou programas de terceiros é proibido.</p>
          <p><strong style={{ color: 'var(--ember)' }}>3.</strong> Explorar bugs do servidor é proibido. Reporte à equipe.</p>
          <p><strong style={{ color: 'var(--ember)' }}>4.</strong> Contas compartilhadas são de responsabilidade do dono.</p>
          <p><strong style={{ color: 'var(--ember)' }}>5.</strong> Multiclient permitido até 5 contas.</p>
          <p><strong style={{ color: 'var(--ember)' }}>6.</strong> Tentativas de invasão resultam em banimento permanente.</p>
        </div>
        <h3 style={{ color: 'var(--gold)', fontSize: 18, margin: '24px 0 16px' }}>⚔️ PvP</h3>
        <div style={{ color: 'var(--bone)', fontSize: 14, lineHeight: 1.8 }}>
          <p>PvP livre em todos os mapas exceto áreas seguras (Lorencia, Noria, Devias).</p>
        </div>
        <h3 style={{ color: 'var(--gold)', fontSize: 18, margin: '24px 0 16px' }}>🛡️ Penalidades</h3>
        <div style={{ color: 'var(--bone)', fontSize: 14, lineHeight: 1.8 }}>
          <p>1a infracao: Aviso | 2a: Ban 3 dias | 3a: Ban permanente</p>
        </div>
        <div style={{ textAlign: 'center', marginTop: 40, color: 'var(--bone-dim)', fontSize: 12 }}><p>MuKaBum — Season 6 Takumi</p></div>
      </div>
    </div>
  );
}

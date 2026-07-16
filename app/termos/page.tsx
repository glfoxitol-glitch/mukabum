export default function TermosPage() {
  return (
    <div className="wrap" style={{ paddingTop: 100, paddingBottom: 60 }}>
      <div className="sec-label"><div className="bar"></div><h2 className="rune">Termos de Servico</h2><div className="rule"></div><span className="diamond"></span></div>
      <div style={{ maxWidth: 800, margin: '30px auto 0', background: 'var(--iron)', border: '1px solid var(--iron-3)', borderRadius: 8, padding: 30 }}>
        <h3 style={{ color: 'var(--gold)', fontSize: 18, marginBottom: 16 }}>📋 Termos e Condicoes</h3>
        <div style={{ color: 'var(--bone)', fontSize: 14, lineHeight: 1.8 }}>
          <p><strong style={{ color: 'var(--ember)' }}>1.</strong> Ao criar uma conta voce concorda com os termos.</p>
          <p><strong style={{ color: 'var(--ember)' }}>2.</strong> O servidor nao se responsabiliza por perda de itens.</p>
          <p><strong style={{ color: 'var(--ember)' }}>3.</strong> Doacoes sao voluntarias e nao reembolsaveis.</p>
          <p><strong style={{ color: 'var(--ember)' }}>4.</strong> Manutencoes podem ocorrer sem aviso previo.</p>
          <p><strong style={{ color: 'var(--ember)' }}>5.</strong> A equipe pode alterar rates e configuracoes.</p>
        </div>
        <h3 style={{ color: 'var(--gold)', fontSize: 18, margin: '24px 0 16px' }}>🔒 Privacidade</h3>
        <div style={{ color: 'var(--bone)', fontSize: 14, lineHeight: 1.8 }}>
          <p>Suas informacoes nao sao compartilhadas com terceiros.</p>
        </div>
        <div style={{ textAlign: 'center', marginTop: 40, color: 'var(--bone-dim)', fontSize: 12 }}><p>MuKaBum — Season 6 Takumi</p></div>
      </div>
    </div>
  );
}

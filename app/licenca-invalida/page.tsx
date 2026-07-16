export default function LicencaInvalidaPage() {
  return (
    <div style={{
      minHeight: "100vh",
      background: "#08070a",
      color: "#f2ece0",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "system-ui, sans-serif",
      textAlign: "center",
      padding: "20px",
    }}>
      <div>
        <div style={{ fontSize: "48px", marginBottom: "10px" }}>🚧</div>
        <h1 style={{ fontSize: "24px", margin: "0 0 10px 0" }}>Site em construção</h1>
        <p style={{ color: "#b8b0a3", fontSize: "14px", maxWidth: "420px", margin: "0 auto" }}>
          A licença deste site está vencida ou inválida. Entre em contato com o
          suporte do BJTempest para reativar o acesso.
        </p>
      </div>
    </div>
  );
}

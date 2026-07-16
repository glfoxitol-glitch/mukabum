"use client";

import { useEffect, useState } from "react";

type StatusData = {
  online: boolean;
  contas: number;
  personagens: number;
  jogadoresOnline: number;
};

type ComandoRow = {
  id: number;
  comando: string;
  executado: number;
  resultado: string | null;
  criado_em: string;
};

const ATALHOS = ["/reload item", "/reload all", "/reload monster", "/reload common"];

const EXCELENTES = [
  { bit: 1, label: "Excelente 1 - Zen +" },
  { bit: 2, label: "Excelente 2 - Exp +" },
  { bit: 4, label: "Excelente 3 - Dano/Wizardry +" },
  { bit: 8, label: "Excelente 4 - Velocidade +7" },
  { bit: 16, label: "Excelente 5 - Redução de Dano" },
  { bit: 32, label: "Excelente 6 - HP/MP Restaurado" },
];

export default function ControlePage() {
  const [activeTab, setActiveTab] = useState<"status" | "comandos" | "itens">("status");

  const [status, setStatus] = useState<StatusData | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [comando, setComando] = useState("");
  const [historico, setHistorico] = useState<ComandoRow[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [msg, setMsg] = useState("");

  const [secao, setSecao] = useState("0");
  const [tipo, setTipo] = useState("0");
  const [level, setLevel] = useState("0");
  const [option, setOption] = useState("0");
  const [skill, setSkill] = useState(false);
  const [luck, setLuck] = useState(false);
  const [socket, setSocket] = useState("0");
  const [excelentes, setExcelentes] = useState<number[]>([]);
  const [itemMsg, setItemMsg] = useState("");

  useEffect(() => {
    loadStatus();
    loadHistorico();
  }, []);

  async function loadStatus() {
    setLoadingStatus(true);
    try {
      const res = await fetch("/api/server/status");
      const data = await res.json();
      setStatus(data);
    } catch {
      setStatus({ online: false, contas: 0, personagens: 0, jogadoresOnline: 0 });
    } finally {
      setLoadingStatus(false);
    }
  }

  async function loadHistorico() {
    try {
      const res = await fetch("/api/server/comando");
      const data = await res.json();
      if (res.ok) setHistorico(data.comandos || []);
    } catch {}
  }

  async function enviarComando(texto: string) {
    if (!texto.trim()) return;
    setEnviando(true);
    setMsg("");
    try {
      const res = await fetch("/api/server/comando", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comando: texto }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao enviar comando");
      setMsg("Comando enviado com sucesso!");
      setComando("");
      loadHistorico();
    } catch (err: any) {
      setMsg("Erro: " + err.message);
    } finally {
      setEnviando(false);
    }
  }

  function toggleExcelente(bit: number) {
    setExcelentes((prev) => (prev.includes(bit) ? prev.filter((b) => b !== bit) : [...prev, bit]));
  }

  function maxExc() {
    setExcelentes(EXCELENTES.map((e) => e.bit));
  }

  function limparItem() {
    setSecao("0");
    setTipo("0");
    setLevel("0");
    setOption("0");
    setSkill(false);
    setLuck(false);
    setSocket("0");
    setExcelentes([]);
    setItemMsg("");
  }

  async function criarItem() {
    const excValue = excelentes.reduce((acc, bit) => acc + bit, 0);
    const texto = `/make ${secao} ${tipo} ${level} ${option} ${skill ? 1 : 0} ${luck ? 1 : 0} ${socket} ${excValue}`;
    setItemMsg("");
    try {
      const res = await fetch("/api/server/comando", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comando: texto }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao criar item");
      setItemMsg("Comando de criação enviado: " + texto);
      loadHistorico();
    } catch (err: any) {
      setItemMsg("Erro: " + err.message);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "12px",
    borderRadius: "8px",
    border: "1px solid #333",
    background: "#0f0f1a",
    color: "#fff",
    fontSize: "14px",
    boxSizing: "border-box",
  };

  const labelStyle: React.CSSProperties = {
    color: "#ccc",
    fontSize: "13px",
    display: "block",
    marginBottom: "5px",
  };

  return (
    <div>
      <h1 style={{ color: "#fff", fontSize: "24px", marginBottom: "25px" }}>Controle do Servidor</h1>

      <div style={{ display: "flex", gap: "10px", marginBottom: "25px", flexWrap: "wrap" }}>
        {(["status", "comandos", "itens"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: "10px 20px",
              borderRadius: "8px",
              border: "none",
              background: activeTab === tab ? "#ff6600" : "#1a1a2e",
              color: "#fff",
              cursor: "pointer",
              fontWeight: "bold",
              textTransform: "capitalize",
            }}
          >
            {tab === "status" ? "Status" : tab === "comandos" ? "Comandos" : "Itens"}
          </button>
        ))}
      </div>

      {activeTab === "status" && (
        <div>
          {loadingStatus ? (
            <p style={{ color: "#888" }}>Carregando...</p>
          ) : (
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "15px",
                  borderRadius: "10px",
                  background: status?.online ? "rgba(76,175,80,0.1)" : "rgba(255,68,68,0.1)",
                  border: "1px solid " + (status?.online ? "#4CAF50" : "#ff4444"),
                  marginBottom: "20px",
                  maxWidth: "500px",
                }}
              >
                <span
                  style={{
                    width: "14px",
                    height: "14px",
                    borderRadius: "50%",
                    background: status?.online ? "#4CAF50" : "#ff4444",
                    display: "inline-block",
                  }}
                />
                <span style={{ color: status?.online ? "#4CAF50" : "#ff4444", fontWeight: "bold" }}>
                  Servidor {status?.online ? "Online" : "Offline"}
                </span>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                  gap: "15px",
                  maxWidth: "700px",
                }}
              >
                {[
                  { label: "Contas", value: status?.contas ?? 0 },
                  { label: "Personagens", value: status?.personagens ?? 0 },
                  { label: "Jogadores Online", value: status?.jogadoresOnline ?? 0 },
                ].map((card) => (
                  <div
                    key={card.label}
                    style={{
                      background: "#12121f",
                      border: "1px solid #1a1a2e",
                      borderRadius: "10px",
                      padding: "20px",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ color: "#ff6600", fontSize: "28px", fontWeight: "bold" }}>{card.value}</div>
                    <div style={{ color: "#888", fontSize: "13px", marginTop: "5px" }}>{card.label}</div>
                  </div>
                ))}
              </div>

              <button
                onClick={loadStatus}
                style={{
                  marginTop: "20px",
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "1px solid #333",
                  background: "transparent",
                  color: "#ccc",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                Atualizar
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === "comandos" && (
        <div>
          <div style={{ maxWidth: "600px", marginBottom: "20px" }}>
            <label style={labelStyle}>Comando</label>
            <textarea
              value={comando}
              onChange={(e) => setComando(e.target.value)}
              placeholder="/reload item"
              rows={3}
              style={{ ...inputStyle, resize: "vertical", fontFamily: "monospace" }}
            />
            <button
              onClick={() => enviarComando(comando)}
              disabled={enviando || !comando.trim()}
              style={{
                marginTop: "10px",
                padding: "12px 30px",
                borderRadius: "8px",
                border: "none",
                background: enviando || !comando.trim() ? "#333" : "#ff6600",
                color: "#fff",
                cursor: enviando || !comando.trim() ? "not-allowed" : "pointer",
                fontSize: "14px",
                fontWeight: "bold",
              }}
            >
              {enviando ? "Enviando..." : "Executar"}
            </button>
          </div>

          <div style={{ marginBottom: "25px" }}>
            <p style={{ color: "#888", fontSize: "13px", marginBottom: "10px" }}>Atalhos</p>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              {ATALHOS.map((a) => (
                <button
                  key={a}
                  onClick={() => enviarComando(a)}
                  disabled={enviando}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    border: "1px solid #333",
                    background: "#1a1a2e",
                    color: "#ff6600",
                    cursor: enviando ? "not-allowed" : "pointer",
                    fontSize: "13px",
                    fontFamily: "monospace",
                  }}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          {msg && (
            <div
              style={{
                padding: "10px",
                borderRadius: "8px",
                marginBottom: "20px",
                maxWidth: "600px",
                background: msg.startsWith("Erro") ? "rgba(255,68,68,0.1)" : "rgba(76,175,80,0.1)",
                border: "1px solid " + (msg.startsWith("Erro") ? "#ff4444" : "#4CAF50"),
                color: msg.startsWith("Erro") ? "#ff4444" : "#4CAF50",
                fontSize: "13px",
              }}
            >
              {msg}
            </div>
          )}

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #1a1a2e" }}>
                  <th style={{ color: "#888", padding: "10px", textAlign: "left", fontSize: "12px" }}>Comando</th>
                  <th style={{ color: "#888", padding: "10px", textAlign: "left", fontSize: "12px" }}>Executado</th>
                  <th style={{ color: "#888", padding: "10px", textAlign: "left", fontSize: "12px" }}>Data</th>
                </tr>
              </thead>
              <tbody>
                {historico.length === 0 && (
                  <tr>
                    <td colSpan={3} style={{ color: "#666", padding: "20px", textAlign: "center" }}>
                      Nenhum comando enviado
                    </td>
                  </tr>
                )}
                {historico.map((h) => (
                  <tr key={h.id} style={{ borderBottom: "1px solid #1a1a2e" }}>
                    <td style={{ color: "#fff", padding: "10px", fontSize: "13px", fontFamily: "monospace" }}>{h.comando}</td>
                    <td style={{ padding: "10px", fontSize: "13px" }}>
                      <span style={{ color: h.executado ? "#4CAF50" : "#ff9800" }}>
                        {h.executado ? "Sim" : "Pendente"}
                      </span>
                    </td>
                    <td style={{ color: "#888", padding: "10px", fontSize: "13px" }}>{h.criado_em}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "itens" && (
        <div style={{ maxWidth: "500px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", marginBottom: "15px" }}>
            <div>
              <label style={labelStyle}>Seção</label>
              <input type="number" value={secao} onChange={(e) => setSecao(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Tipo</label>
              <input type="number" value={tipo} onChange={(e) => setTipo(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Level</label>
              <input type="number" value={level} onChange={(e) => setLevel(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Option</label>
              <input type="number" value={option} onChange={(e) => setOption(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Socket</label>
              <input type="number" value={socket} onChange={(e) => setSocket(e.target.value)} style={inputStyle} />
            </div>
          </div>

          <div style={{ display: "flex", gap: "20px", marginBottom: "20px" }}>
            <label style={{ color: "#ccc", fontSize: "13px", display: "flex", alignItems: "center", gap: "6px" }}>
              <input type="checkbox" checked={skill} onChange={(e) => setSkill(e.target.checked)} />
              Skill
            </label>
            <label style={{ color: "#ccc", fontSize: "13px", display: "flex", alignItems: "center", gap: "6px" }}>
              <input type="checkbox" checked={luck} onChange={(e) => setLuck(e.target.checked)} />
              Luck
            </label>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <p style={{ color: "#888", fontSize: "13px", marginBottom: "10px" }}>Excellent</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              {EXCELENTES.map((e) => (
                <label
                  key={e.bit}
                  style={{ color: "#ccc", fontSize: "12px", display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <input
                    type="checkbox"
                    checked={excelentes.includes(e.bit)}
                    onChange={() => toggleExcelente(e.bit)}
                  />
                  {e.label}
                </label>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
            <button
              onClick={maxExc}
              style={{
                padding: "8px 16px",
                borderRadius: "6px",
                border: "1px solid #4CAF50",
                background: "transparent",
                color: "#4CAF50",
                cursor: "pointer",
                fontSize: "12px",
              }}
            >
              Max Exc
            </button>
            <button
              onClick={limparItem}
              style={{
                padding: "8px 16px",
                borderRadius: "6px",
                border: "1px solid #333",
                background: "transparent",
                color: "#ff4444",
                cursor: "pointer",
                fontSize: "12px",
              }}
            >
              Limpar
            </button>
          </div>

          {itemMsg && (
            <div
              style={{
                padding: "10px",
                borderRadius: "8px",
                marginBottom: "15px",
                background: itemMsg.startsWith("Erro") ? "rgba(255,68,68,0.1)" : "rgba(76,175,80,0.1)",
                border: "1px solid " + (itemMsg.startsWith("Erro") ? "#ff4444" : "#4CAF50"),
                color: itemMsg.startsWith("Erro") ? "#ff4444" : "#4CAF50",
                fontSize: "13px",
                fontFamily: "monospace",
                wordBreak: "break-all",
              }}
            >
              {itemMsg}
            </div>
          )}

          <button
            onClick={criarItem}
            style={{
              padding: "12px 40px",
              borderRadius: "8px",
              border: "none",
              background: "#ff6600",
              color: "#fff",
              cursor: "pointer",
              fontSize: "16px",
              fontWeight: "bold",
            }}
          >
            Criar Item
          </button>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

interface Premio {
  nome: string;
  raridade: string;
}

export default function RoletaPage() {
  const [probLendario, setProbLendario] = useState(2);
  const [probEpico, setProbEpico] = useState(8);
  const [probRaro, setProbRaro] = useState(25);
  const [probComum, setProbComum] = useState(65);
  const [custo, setCusto] = useState("100");
  const [moeda, setMoeda] = useState("WCoinC");
  const [duracao, setDuracao] = useState("5000");
  const [activeTab, setActiveTab] = useState("config");
  const [premios, setPremios] = useState<Premio[]>([]);
  const [historico, setHistorico] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const totalProb = probLendario + probEpico + probRaro + probComum;

  useEffect(() => {
    loadConfig();
    loadHistorico();
  }, []);

  async function loadConfig() {
    try {
      const token = localStorage.getItem("admin_token");
      const res = await fetch("/api/admin/config", {
        headers: { Authorization: "Bearer " + (token || "") },
      });
      const data = await res.json();
      if (res.ok && data) {
        if (data.roulette_prob_lendario) setProbLendario(parseInt(data.roulette_prob_lendario));
        if (data.roulette_prob_epico) setProbEpico(parseInt(data.roulette_prob_epico));
        if (data.roulette_prob_raro) setProbRaro(parseInt(data.roulette_prob_raro));
        if (data.roulette_prob_comum) setProbComum(parseInt(data.roulette_prob_comum));
        if (data.roulette_custo) setCusto(data.roulette_custo);
        if (data.roulette_moeda) setMoeda(data.roulette_moeda);
        if (data.roulette_duracao) setDuracao(data.roulette_duracao);
        if (data.roulette_premios) {
          try { setPremios(JSON.parse(data.roulette_premios)); } catch {}
        }
      }
    } catch {}
  }

  async function loadHistorico() {
    try {
      const token = localStorage.getItem("admin_token");
      const pool = await fetch("/api/admin/config", {
        headers: { Authorization: "Bearer " + (token || "") },
      });
    } catch {}
    try {
      const res = await fetch("/api/admin/config", {
        headers: { Authorization: "Bearer " + (localStorage.getItem("admin_token") || "") },
      });
    } catch {}
  }

  async function handleSave() {
    setSaving(true);
    setMsg("");
    try {
      const token = localStorage.getItem("admin_token");
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (token || "") },
        body: JSON.stringify({
          updates: {
            roulette_prob_lendario: String(probLendario),
            roulette_prob_epico: String(probEpico),
            roulette_prob_raro: String(probRaro),
            roulette_prob_comum: String(probComum),
            roulette_custo: custo,
            roulette_moeda: moeda,
            roulette_duracao: duracao,
            roulette_premios: JSON.stringify(premios),
          }
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setMsg("Configuracoes salvas com sucesso!");
    } catch (err: any) { setMsg("Erro: " + err.message); }
    finally { setSaving(false); }
  }

  function addPremio(raridade: string) {
    setPremios([...premios, { nome: "", raridade }]);
  }

  function removePremio(index: number) {
    setPremios(premios.filter((_, i) => i !== index));
  }

  function updatePremio(index: number, nome: string) {
    const updated = [...premios];
    updated[index] = { ...updated[index], nome };
    setPremios(updated);
  }

  const raridades = ["lendario", "epico", "raro", "comum"];
  const raridadeColors: Record<string, string> = {
    lendario: "#ff6600",
    epico: "#9C27B0",
    raro: "#2196F3",
    comum: "#4CAF50",
  };

  return (
    <div>
      <h1 style={{ color: "#fff", fontSize: "24px", marginBottom: "25px" }}>Configuracao da Roleta</h1>

      <div style={{ display: "flex", gap: "10px", marginBottom: "25px" }}>
        {["config", "premios", "historico"].map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: "10px 20px", borderRadius: "8px", border: "none",
            background: activeTab === tab ? "#ff6600" : "#1a1a2e",
            color: "#fff", cursor: "pointer", fontWeight: "bold",
            textTransform: "capitalize"
          }}>{tab === "config" ? "Configuracao" : tab === "premios" ? "Premios" : "Historico"}</button>
        ))}
      </div>

      {activeTab === "config" && (
        <div style={{ maxWidth: "500px" }}>
          {raridades.map((rar) => (
            <div key={rar} style={{ marginBottom: "20px" }}>
              <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>
                Probabilidade {rar.charAt(0).toUpperCase() + rar.slice(1)}: {eval("prob" + rar.charAt(0).toUpperCase() + rar.slice(1))}%
              </label>
              <input type="range" min="0" max="100"
                value={eval("prob" + rar.charAt(0).toUpperCase() + rar.slice(1))}
                onChange={(e) => {
                  const fn = "setProb" + rar.charAt(0).toUpperCase() + rar.slice(1);
                  eval(fn + "(parseInt(e.target.value))");
                }}
                style={{ width: "100%" }} />
            </div>
          ))}
          <div style={{
            padding: "10px", borderRadius: "8px", marginBottom: "20px",
            background: totalProb === 100 ? "rgba(76,175,80,0.1)" : "rgba(255,68,68,0.1)",
            border: "1px solid " + (totalProb === 100 ? "#4CAF50" : "#ff4444"),
            color: totalProb === 100 ? "#4CAF50" : "#ff4444",
            fontSize: "14px", textAlign: "center"
          }}>
            Total: {totalProb}% {totalProb === 100 ? "" : "(deve ser 100%)"}
          </div>

          <div style={{ marginBottom: "15px" }}>
            <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Custo por Giro</label>
            <input type="number" value={custo} onChange={(e) => setCusto(e.target.value)}
              style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "14px", boxSizing: "border-box" }} />
          </div>
          <div style={{ marginBottom: "15px" }}>
            <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Moeda</label>
            <select value={moeda} onChange={(e) => setMoeda(e.target.value)}
              style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "14px", boxSizing: "border-box" }}>
              <option value="WCoinC">WCoinC</option>
              <option value="WCoinP">WCoinP</option>
              <option value="GoblinPoint">GoblinPoint</option>
            </select>
          </div>
          <div style={{ marginBottom: "20px" }}>
            <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Duracao do Giro (ms)</label>
            <input type="number" value={duracao} onChange={(e) => setDuracao(e.target.value)}
              style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "14px", boxSizing: "border-box" }} />
          </div>
        </div>
      )}

      {activeTab === "premios" && (
        <div>
          {raridades.map((raridade) => (
            <div key={raridade} style={{
              background: "#12121f", border: "1px solid " + (raridadeColors[raridade] || "#1a1a2e"),
              borderRadius: "10px", padding: "15px", marginBottom: "15px"
            }}>
              <h3 style={{ color: raridadeColors[raridade] || "#ff6600", margin: "0 0 10px 0", textTransform: "capitalize" }}>
                {raridade}
              </h3>
              {premios.filter(p => p.raridade === raridade).map((p, idx) => {
                const realGlobalIdx = premios.indexOf(p);
                return (
                  <div key={realGlobalIdx} style={{ display: "flex", gap: "10px", marginBottom: "8px", alignItems: "center" }}>
                    <input type="text" value={p.nome} onChange={(e) => updatePremio(realGlobalIdx, e.target.value)}
                      placeholder="Nome do premio"
                      style={{ flex: 1, padding: "8px", borderRadius: "6px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "13px" }} />
                    <button onClick={() => removePremio(realGlobalIdx)} style={{
                      padding: "6px 12px", borderRadius: "6px", border: "1px solid #333",
                      background: "transparent", color: "#ff4444", cursor: "pointer", fontSize: "12px"
                    }}>Remover</button>
                  </div>
                );
              })}
              <button onClick={() => addPremio(raridade)} style={{
                padding: "6px 14px", borderRadius: "6px", border: "1px solid #4CAF50",
                background: "transparent", color: "#4CAF50", cursor: "pointer", fontSize: "12px", marginTop: "5px"
              }}>+ Adicionar</button>
            </div>
          ))}
        </div>
      )}

      {activeTab === "historico" && (
        <div>
          <p style={{ color: "#888", marginBottom: "15px" }}>Ultimos giros registrados</p>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #1a1a2e" }}>
                  <th style={{ color: "#888", padding: "10px", textAlign: "left", fontSize: "12px" }}>Conta</th>
                  <th style={{ color: "#888", padding: "10px", textAlign: "left", fontSize: "12px" }}>Premio</th>
                  <th style={{ color: "#888", padding: "10px", textAlign: "left", fontSize: "12px" }}>Raridade</th>
                  <th style={{ color: "#888", padding: "10px", textAlign: "left", fontSize: "12px" }}>Custo</th>
                  <th style={{ color: "#888", padding: "10px", textAlign: "left", fontSize: "12px" }}>Data</th>
                </tr>
              </thead>
              <tbody>
                {historico.length === 0 && (
                  <tr><td colSpan={5} style={{ color: "#666", padding: "20px", textAlign: "center" }}>Nenhum registro</td></tr>
                )}
                {historico.map((h, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #1a1a2e" }}>
                    <td style={{ color: "#ccc", padding: "10px", fontSize: "13px" }}>{h.account}</td>
                    <td style={{ color: "#fff", padding: "10px", fontSize: "13px" }}>{h.premio}</td>
                    <td style={{ color: "#ff6600", padding: "10px", fontSize: "13px" }}>{h.raridade}</td>
                    <td style={{ color: "#888", padding: "10px", fontSize: "13px" }}>{h.custo}</td>
                    <td style={{ color: "#888", padding: "10px", fontSize: "13px" }}>{h.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{ marginTop: "25px" }}>
        {msg && (
          <div style={{
            padding: "10px", borderRadius: "8px", marginBottom: "15px",
            background: msg.startsWith("Erro") ? "rgba(255,68,68,0.1)" : "rgba(76,175,80,0.1)",
            border: "1px solid " + (msg.startsWith("Erro") ? "#ff4444" : "#4CAF50"),
            color: msg.startsWith("Erro") ? "#ff4444" : "#4CAF50", fontSize: "13px"
          }}>{msg}</div>
        )}
        {activeTab !== "historico" && (
          <button onClick={handleSave} disabled={saving || totalProb !== 100} style={{
            padding: "12px 40px", borderRadius: "8px", border: "none",
            background: saving || totalProb !== 100 ? "#333" : "#ff6600",
            color: "#fff", cursor: saving || totalProb !== 100 ? "not-allowed" : "pointer",
            fontSize: "16px", fontWeight: "bold"
          }}>{saving ? "Salvando..." : "Salvar Tudo"}</button>
        )}
      </div>
    </div>
  );
}

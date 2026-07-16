"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function ConfigBancoPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [form, setForm] = useState({ ip: "", porta: "1433", usuario: "", senha: "", banco: "" });
  const [configurado, setConfigurado] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("admin_token");
    if (!token) {
      router.push("/admin/login");
      return;
    }
    setChecking(false);
    loadConfig(token);
  }, [router]);

  async function loadConfig(token: string) {
    try {
      const res = await fetch("/api/client-db/config", {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (res.ok && data.configurado) {
        setConfigurado(true);
        setForm((prev) => ({ ...prev, ip: data.ip, porta: String(data.porta), usuario: data.usuario, banco: data.banco }));
      }
    } catch {}
  }

  async function handleSubmit(testOnly: boolean) {
    setMsg(null);
    if (testOnly) setTesting(true); else setSaving(true);
    try {
      const token = localStorage.getItem("admin_token");
      const res = await fetch("/api/client-db/config", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (token || "") },
        body: JSON.stringify({ ...form, porta: Number(form.porta), testOnly }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro desconhecido");
      setMsg({ tipo: "ok", texto: data.message });
      if (!testOnly) setConfigurado(true);
    } catch (err: any) {
      setMsg({ tipo: "erro", texto: err.message });
    } finally {
      setTesting(false);
      setSaving(false);
    }
  }

  if (checking) {
    return (
      <div style={{ minHeight: "100vh", background: "#0a0a0f", display: "flex", alignItems: "center", justifyContent: "center", color: "#ff6600" }}>
        Carregando...
      </div>
    );
  }

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #333",
    background: "#0f0f1a", color: "#fff", fontSize: "13px", boxSizing: "border-box",
  };
  const labelStyle: React.CSSProperties = { color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" };

  return (
    <div style={{ minHeight: "100vh", background: "#0a0a0f", fontFamily: "system-ui, sans-serif", padding: "40px 20px" }}>
      <div style={{ maxWidth: "520px", margin: "0 auto" }}>
        <h1 style={{ color: "#fff", fontSize: "22px", marginBottom: "6px" }}>Configurar Banco de Dados</h1>
        <p style={{ color: "#888", fontSize: "13px", marginBottom: "25px" }}>
          Conecte o site ao seu próprio SQL Server. {configurado ? "Já existe uma conexão configurada." : "Nenhuma conexão configurada ainda — o site está usando o banco padrão."}
        </p>

        <div style={{ background: "#12121f", border: "1px solid #1a1a2e", borderRadius: "10px", padding: "20px" }}>
          <div style={{ marginBottom: "14px" }}>
            <label style={labelStyle}>IP / Host do SQL Server</label>
            <input style={inputStyle} value={form.ip} onChange={(e) => setForm({ ...form, ip: e.target.value })} placeholder="181.215.236.118" />
          </div>
          <div style={{ marginBottom: "14px" }}>
            <label style={labelStyle}>Porta</label>
            <input style={inputStyle} value={form.porta} onChange={(e) => setForm({ ...form, porta: e.target.value })} placeholder="1433" />
          </div>
          <div style={{ marginBottom: "14px" }}>
            <label style={labelStyle}>Usuário</label>
            <input style={inputStyle} value={form.usuario} onChange={(e) => setForm({ ...form, usuario: e.target.value })} placeholder="sa" />
          </div>
          <div style={{ marginBottom: "14px" }}>
            <label style={labelStyle}>Senha</label>
            <input type="password" style={inputStyle} value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} placeholder="••••••••" />
          </div>
          <div style={{ marginBottom: "20px" }}>
            <label style={labelStyle}>Banco de Dados</label>
            <input style={inputStyle} value={form.banco} onChange={(e) => setForm({ ...form, banco: e.target.value })} placeholder="MuOnline" />
          </div>

          {msg && (
            <div style={{
              padding: "10px", borderRadius: "8px", marginBottom: "15px", fontSize: "13px",
              background: msg.tipo === "erro" ? "rgba(255,68,68,0.1)" : "rgba(76,175,80,0.1)",
              border: "1px solid " + (msg.tipo === "erro" ? "#ff4444" : "#4CAF50"),
              color: msg.tipo === "erro" ? "#ff4444" : "#4CAF50",
            }}>{msg.texto}</div>
          )}

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={() => handleSubmit(true)}
              disabled={testing || saving}
              style={{
                flex: 1, padding: "12px", borderRadius: "8px", border: "1px solid #333",
                background: "transparent", color: "#fff", cursor: testing ? "not-allowed" : "pointer", fontSize: "14px",
              }}
            >
              {testing ? "Testando..." : "Testar Conexão"}
            </button>
            <button
              onClick={() => handleSubmit(false)}
              disabled={testing || saving}
              style={{
                flex: 1, padding: "12px", borderRadius: "8px", border: "none",
                background: saving ? "#333" : "#ff6600", color: "#fff", fontWeight: "bold",
                cursor: saving ? "not-allowed" : "pointer", fontSize: "14px",
              }}
            >
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Erro ao fazer login");
        setLoading(false);
        return;
      }

      localStorage.setItem("admin_token", data.token);
      router.push("/admin/dashboard");
    } catch (err) {
      setError("Erro de conexao com o servidor");
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 100%)",
      fontFamily: "system-ui, sans-serif"
    }}>
      <div style={{
        background: "#1a1a2e",
        border: "1px solid #ff6600",
        borderRadius: "16px",
        padding: "40px",
        width: "100%",
        maxWidth: "400px",
        boxShadow: "0 0 30px rgba(255,102,0,0.2)"
      }}>
        <div style={{ textAlign: "center", marginBottom: "30px" }}>
          <h1 style={{ color: "#ff6600", fontSize: "28px", margin: "0 0 5px 0" }}>Mukabum</h1>
          <p style={{ color: "#888", margin: 0, fontSize: "14px" }}>Painel Administrativo</p>
        </div>
        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{
              background: "rgba(255,0,0,0.1)",
              border: "1px solid #ff3333",
              color: "#ff3333",
              padding: "10px",
              borderRadius: "8px",
              marginBottom: "15px",
              fontSize: "13px",
              textAlign: "center"
            }}>{error}</div>
          )}
          <div style={{ marginBottom: "15px" }}>
            <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Usuario</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid #333",
                background: "#0f0f1a",
                color: "#fff",
                fontSize: "14px",
                outline: "none",
                boxSizing: "border-box"
              }}
              placeholder="Digite seu usuario"
              required
            />
          </div>
          <div style={{ marginBottom: "20px" }}>
            <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Senha</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid #333",
                background: "#0f0f1a",
                color: "#fff",
                fontSize: "14px",
                outline: "none",
                boxSizing: "border-box"
              }}
              placeholder="Digite sua senha"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: "8px",
              border: "none",
              background: loading ? "#663300" : "#ff6600",
              color: "#fff",
              fontSize: "16px",
              fontWeight: "bold",
              cursor: loading ? "not-allowed" : "pointer",
              transition: "all 0.3s"
            }}
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}

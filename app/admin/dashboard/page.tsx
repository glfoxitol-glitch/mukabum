"use client";

import { useEffect, useState } from "react";

interface Stats {
  totalAccounts: number;
  online: number;
  totalNews: number;
  totalEvents: number;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchStats();
  }, []);

  async function fetchStats() {
    try {
      const token = localStorage.getItem("admin_token");
      const res = await fetch("/api/admin/stats", {
        headers: { Authorization: "Bearer " + (token || "") },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro");
      setStats(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const cards = [
    { label: "Total de Contas", value: stats?.totalAccounts ?? 0, icon: "\ud83d\udc64", color: "#4CAF50" },
    { label: "Jogadores Online", value: stats?.online ?? 0, icon: "\ud83c\udfae", color: "#2196F3" },
    { label: "Noticias", value: stats?.totalNews ?? 0, icon: "\ud83d\udcf0", color: "#FF9800" },
    { label: "Eventos", value: stats?.totalEvents ?? 0, icon: "\ud83c\udf89", color: "#E91E63" },
  ];

  if (loading) {
    return (
      <div style={{ color: "#888", textAlign: "center", marginTop: "100px" }}>
        Carregando...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ color: "#ff4444", textAlign: "center", marginTop: "100px" }}>
        Erro: {error}
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ color: "#fff", fontSize: "24px", marginBottom: "25px" }}>Dashboard</h1>
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "20px"
      }}>
        {cards.map((card) => (
          <div key={card.label} style={{
            background: "#12121f",
            border: "1px solid #1a1a2e",
            borderRadius: "12px",
            padding: "25px",
            position: "relative",
            overflow: "hidden"
          }}>
            <div style={{ fontSize: "32px", marginBottom: "10px" }}>{card.icon}</div>
            <div style={{ color: "#666", fontSize: "13px", marginBottom: "5px" }}>{card.label}</div>
            <div style={{ color: card.color, fontSize: "36px", fontWeight: "bold" }}>{card.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

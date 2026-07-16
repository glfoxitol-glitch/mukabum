"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminStreamersPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/admin/streamers", {
      headers: { Authorization: "Bearer " + (localStorage.getItem("admin_token") || "") },
    })
    .then(r => r.json())
    .then(data => { if (Array.isArray(data)) setItems(data); else setItems([]); })
    .catch(() => {})
    .finally(() => setLoading(false));
  }, []);

  async function handleDelete(id: number) {
    if (!confirm("Excluir streamer?")) return;
    try {
      const token = localStorage.getItem("admin_token");
      await fetch("/api/admin/streamers/" + id, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + (token || "") },
      });
      setItems(items.filter(i => i.id !== id));
    } catch (err: any) { alert(err.message); }
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "25px" }}>
        <h1 style={{ color: "#fff", fontSize: "24px", margin: 0 }}>Streamers</h1>
        <button onClick={() => router.push("/admin/streamers/novo")} style={{
          padding: "10px 20px", borderRadius: "8px", border: "none",
          background: "#ff6600", color: "#fff", cursor: "pointer", fontWeight: "bold"
        }}>+ Novo Streamer</button>
      </div>
      {loading && <p style={{ color: "#888" }}>Carregando...</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {items.map((item) => (
          <div key={item.id} style={{
            background: "#12121f", border: "1px solid #1a1a2e", borderRadius: "10px",
            padding: "15px 20px", display: "flex", justifyContent: "space-between", alignItems: "center"
          }}>
            <div>
              <span style={{ color: "#fff", fontWeight: "bold", marginRight: "15px" }}>{item.account}</span>
              <span style={{ color: "#888", fontSize: "12px" }}>Twitch: {item.twitch || "-"}</span>
              <span style={{
                color: item.status === "online" ? "#4CAF50" : "#888",
                fontSize: "12px", marginLeft: "10px"
              }}>{item.status}</span>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={() => router.push("/admin/streamers/" + item.id)} style={{
                padding: "6px 12px", borderRadius: "6px", border: "1px solid #333",
                background: "transparent", color: "#4CAF50", cursor: "pointer", fontSize: "12px"
              }}>Editar</button>
              <button onClick={() => handleDelete(item.id)} style={{
                padding: "6px 12px", borderRadius: "6px", border: "1px solid #333",
                background: "transparent", color: "#ff4444", cursor: "pointer", fontSize: "12px"
              }}>Excluir</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

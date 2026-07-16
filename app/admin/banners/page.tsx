"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminBannersPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => { fetchItems(); }, []);

  async function fetchItems() {
    try {
      const token = localStorage.getItem("admin_token");
      const res = await fetch("/api/admin/slides", {
        headers: { Authorization: "Bearer " + (token || "") },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setItems(data);
    } catch (err: any) { alert(err.message); }
    finally { setLoading(false); }
  }

  async function handleDelete(id: number) {
    if (!confirm("Excluir banner?")) return;
    try {
      const token = localStorage.getItem("admin_token");
      await fetch("/api/admin/slides/" + id, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + (token || "") },
      });
      fetchItems();
    } catch (err: any) { alert(err.message); }
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "25px" }}>
        <h1 style={{ color: "#fff", fontSize: "24px", margin: 0 }}>Banners</h1>
        <button onClick={() => router.push("/admin/banners/novo")} style={{
          padding: "10px 20px", borderRadius: "8px", border: "none",
          background: "#ff6600", color: "#fff", cursor: "pointer", fontWeight: "bold"
        }}>+ Novo Banner</button>
      </div>
      {loading && <p style={{ color: "#888" }}>Carregando...</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {items.map((item) => (
          <div key={item.id} style={{
            background: "#12121f", border: "1px solid #1a1a2e", borderRadius: "10px",
            padding: "15px 20px", display: "flex", justifyContent: "space-between", alignItems: "center"
          }}>
            <div>
              <span style={{ color: "#fff", fontWeight: "bold", marginRight: "15px" }}>{item.title || "Sem titulo"}</span>
              <span style={{ color: "#888", fontSize: "12px" }}>Seq: {item.sequence}</span>
              <span style={{ color: item.active ? "#4CAF50" : "#ff4444", fontSize: "12px", marginLeft: "10px" }}>
                {item.active ? "Ativo" : "Inativo"}
              </span>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={() => router.push("/admin/banners/" + item.id)} style={{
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

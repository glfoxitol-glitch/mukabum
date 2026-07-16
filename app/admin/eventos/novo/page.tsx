"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NovoEventoPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [event_date, setEventDate] = useState("");
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem("admin_token");
      const res = await fetch("/api/admin/events", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (token || "") },
        body: JSON.stringify({ title, description, event_date }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      router.push("/admin/eventos");
    } catch (err: any) { alert(err.message); setSaving(false); }
  }

  return (
    <div>
      <h1 style={{ color: "#fff", fontSize: "24px", marginBottom: "25px" }}>Novo Evento</h1>
      <form onSubmit={handleSubmit} style={{ maxWidth: "600px" }}>
        <div style={{ marginBottom: "15px" }}>
          <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Titulo</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
            style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "14px", boxSizing: "border-box" }} required />
        </div>
        <div style={{ marginBottom: "15px" }}>
          <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Descricao</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5}
            style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "14px", boxSizing: "border-box" }} />
        </div>
        <div style={{ marginBottom: "20px" }}>
          <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Data do Evento</label>
          <input type="date" value={event_date} onChange={(e) => setEventDate(e.target.value)}
            style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "14px", boxSizing: "border-box" }} />
        </div>
        <button type="submit" disabled={saving} style={{
          padding: "12px 30px", borderRadius: "8px", border: "none",
          background: saving ? "#663300" : "#ff6600", color: "#fff", cursor: "pointer", fontSize: "16px", fontWeight: "bold"
        }}>{saving ? "Salvando..." : "Salvar"}</button>
      </form>
    </div>
  );
}

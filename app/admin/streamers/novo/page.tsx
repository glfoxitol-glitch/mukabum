"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NovoStreamerPage() {
  const [account, setAccount] = useState("");
  const [twitch, setTwitch] = useState("");
  const [status, setStatus] = useState("offline");
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem("admin_token");
      const res = await fetch("/api/admin/streamers", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (token || "") },
        body: JSON.stringify({ account, twitch, status, link }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      router.push("/admin/streamers");
    } catch (err: any) { alert(err.message); setSaving(false); }
  }

  return (
    <div>
      <h1 style={{ color: "#fff", fontSize: "24px", marginBottom: "25px" }}>Novo Streamer</h1>
      <form onSubmit={handleSubmit} style={{ maxWidth: "600px" }}>
        <div style={{ marginBottom: "15px" }}>
          <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Conta</label>
          <input type="text" value={account} onChange={(e) => setAccount(e.target.value)}
            style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "14px", boxSizing: "border-box" }} required />
        </div>
        <div style={{ marginBottom: "15px" }}>
          <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Twitch (nome do canal)</label>
          <input type="text" value={twitch} onChange={(e) => setTwitch(e.target.value)}
            style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "14px", boxSizing: "border-box" }} />
        </div>
        <div style={{ marginBottom: "15px" }}>
          <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}
            style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "14px", boxSizing: "border-box" }}>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
          </select>
        </div>
        <div style={{ marginBottom: "20px" }}>
          <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Link</label>
          <input type="text" value={link} onChange={(e) => setLink(e.target.value)}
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

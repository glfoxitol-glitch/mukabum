"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";

export default function EditarNoticiaPage() {
  const params = useParams();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [body, setBody] = useState("");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function load() {
      try {
        const token = localStorage.getItem("admin_token");
        const res = await fetch("/api/admin/posts/" + params.id, {
          headers: { Authorization: "Bearer " + (token || "") },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setTitle(data.title);
        setSlug(data.slug);
        setBody(data.body || "");
        setActive(data.active === 1 || data.active === true);
      } catch (err: any) { alert(err.message); }
      finally { setLoading(false); }
    }
    load();
  }, [params.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem("admin_token");
      const res = await fetch("/api/admin/posts/" + params.id, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (token || "") },
        body: JSON.stringify({ title, slug, body, active }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      router.push("/admin/noticias");
    } catch (err: any) { alert(err.message); setSaving(false); }
  }

  if (loading) return <p style={{ color: "#888" }}>Carregando...</p>;

  return (
    <div>
      <h1 style={{ color: "#fff", fontSize: "24px", marginBottom: "25px" }}>Editar Noticia</h1>
      <form onSubmit={handleSubmit} style={{ maxWidth: "800px" }}>
        <div style={{ marginBottom: "15px" }}>
          <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Titulo</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
            style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "14px", boxSizing: "border-box" }} required />
        </div>
        <div style={{ marginBottom: "15px" }}>
          <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Slug</label>
          <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)}
            style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "14px", boxSizing: "border-box" }} required />
        </div>
        <div style={{ marginBottom: "15px" }}>
          <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "5px" }}>Conteudo (HTML)</label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12}
            style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "14px", boxSizing: "border-box", fontFamily: "monospace" }} />
        </div>
        <div style={{ marginBottom: "20px", display: "flex", alignItems: "center", gap: "10px" }}>
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} id="active" />
          <label htmlFor="active" style={{ color: "#ccc", fontSize: "13px" }}>Ativo</label>
        </div>
        <button type="submit" disabled={saving} style={{
          padding: "12px 30px", borderRadius: "8px", border: "none",
          background: saving ? "#663300" : "#ff6600", color: "#fff", cursor: "pointer", fontSize: "16px", fontWeight: "bold"
        }}>{saving ? "Salvando..." : "Salvar"}</button>
      </form>
    </div>
  );
}

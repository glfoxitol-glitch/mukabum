"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Post {
  id: number;
  title: string;
  slug: string;
  active: number;
  create_date: string;
}

export default function AdminNoticiasPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => { fetchPosts(); }, []);

  async function fetchPosts() {
    try {
      const token = localStorage.getItem("admin_token");
      const res = await fetch("/api/admin/posts", {
        headers: { Authorization: "Bearer " + (token || "") },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro");
      setPosts(data);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  }

  async function handleDelete(id: number) {
    if (!confirm("Excluir esta notícia?")) return;
    try {
      const token = localStorage.getItem("admin_token");
      await fetch("/api/admin/posts/" + id, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + (token || "") },
      });
      fetchPosts();
    } catch (err: any) { alert(err.message); }
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "25px" }}>
        <h1 style={{ color: "#fff", fontSize: "24px", margin: 0 }}>Noticias</h1>
        <button onClick={() => router.push("/admin/noticias/novo")} style={{
          padding: "10px 20px", borderRadius: "8px", border: "none",
          background: "#ff6600", color: "#fff", cursor: "pointer", fontWeight: "bold"
        }}>+ Nova Noticia</button>
      </div>
      {loading && <p style={{ color: "#888" }}>Carregando...</p>}
      {error && <p style={{ color: "#ff4444" }}>{error}</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {posts.map((post) => (
          <div key={post.id} style={{
            background: "#12121f", border: "1px solid #1a1a2e", borderRadius: "10px",
            padding: "15px 20px", display: "flex", justifyContent: "space-between", alignItems: "center"
          }}>
            <div>
              <span style={{ color: post.active ? "#4CAF50" : "#ff4444", fontSize: "12px", marginRight: "10px" }}>
                {post.active ? "Ativo" : "Inativo"}
              </span>
              <span style={{ color: "#fff", fontWeight: "bold" }}>{post.title}</span>
              <span style={{ color: "#666", fontSize: "12px", marginLeft: "15px" }}>{post.slug}</span>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={() => router.push("/admin/noticias/" + post.id)} style={{
                padding: "6px 12px", borderRadius: "6px", border: "1px solid #333",
                background: "transparent", color: "#4CAF50", cursor: "pointer", fontSize: "12px"
              }}>Editar</button>
              <button onClick={() => handleDelete(post.id)} style={{
                padding: "6px 12px", borderRadius: "6px", border: "1px solid #333",
                background: "transparent", color: "#ff4444", cursor: "pointer", fontSize: "12px"
              }}>Excluir</button>
            </div>
          </div>
        ))}
        {!loading && posts.length === 0 && (
          <p style={{ color: "#666", textAlign: "center", padding: "40px" }}>Nenhuma notícia encontrada</p>
        )}
      </div>
    </div>
  );
}

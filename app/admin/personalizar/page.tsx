"use client";

import { useEffect, useState } from "react";
import { THEME_PRESETS } from "@/app/themes/presets";

export default function PersonalizarPage() {
  const [config, setConfig] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [applyingTheme, setApplyingTheme] = useState("");
  const [msg, setMsg] = useState("");

  const fields = [
    { section: "Identidade", key: "site_nome", label: "Nome do Site", desc: "Nome principal exibido no header", type: "text" },
    { section: "Identidade", key: "site_titulo", label: "Titulo do Site", desc: "Titulo da pagina (tag title)", type: "text" },
    { section: "Identidade", key: "site_descricao", label: "Descricao", desc: "Descricao do site para SEO", type: "text" },
    { section: "Identidade", key: "site_logo_texto", label: "Texto do Logo", desc: "Texto alternativo se nao houver imagem de logo", type: "text" },
    { section: "Identidade", key: "logo_url", label: "URL do Logo", desc: "Imagem do logo (PNG/SVG). Deixe vazio para usar o padrao", type: "text" },
    { section: "Cores", key: "cor_logo", label: "Cor do Logo / Titulo", desc: "Hexadecimal da cor principal (#ff6600)", type: "color" },
    { section: "Cores", key: "cor_destaque", label: "Cor de Destaque", desc: "Cor dos botoes e links importantes", type: "color" },
    { section: "Cores", key: "cor_fundo", label: "Cor de Fundo", desc: "Cor de fundo principal do site", type: "color" },
    { section: "Cores", key: "cor_texto", label: "Cor do Texto", desc: "Cor padrao para textos", type: "color" },
    { section: "Cores Avancadas", key: "cor_iron", label: "Cor dos Cards", desc: "Fundo dos paineis e cards", type: "color" },
    { section: "Cores Avancadas", key: "cor_crimson", label: "Cor Secundaria", desc: "Cor de alertas e detalhes vermelhos", type: "color" },
    { section: "Cores Avancadas", key: "cor_arcane", label: "Cor de Destaque Arcano", desc: "Cor de detalhes especiais (ex: azul/verde)", type: "color" },
    { section: "Redes Sociais", key: "social_discord", label: "Discord", desc: "Link do servidor Discord", type: "text" },
    { section: "Redes Sociais", key: "social_whatsapp", label: "WhatsApp", desc: "Link do grupo WhatsApp", type: "text" },
    { section: "Redes Sociais", key: "social_instagram", label: "Instagram", desc: "Link do perfil Instagram", type: "text" },
    { section: "Redes Sociais", key: "social_youtube", label: "YouTube", desc: "Link do canal YouTube", type: "text" },
    { section: "Hero", key: "hero_titulo", label: "Titulo do Hero", desc: "Frase principal da pagina inicial", type: "text" },
    { section: "Hero", key: "hero_subtitulo", label: "Subtitulo do Hero", desc: "Texto secundario abaixo do titulo", type: "text" },
    { section: "Hero", key: "hero_botao_texto", label: "Texto do Botao", desc: "Texto do botao CTA", type: "text" },
    { section: "Hero", key: "hero_botao_link", label: "Link do Botao", desc: "URL para onde o botao CTA aponta", type: "text" },
    { section: "Hero", key: "hero_imagem", label: "Imagem de Fundo", desc: "URL da imagem de fundo do hero", type: "text" },
  ];

  const sections = [...new Set(fields.map(f => f.section))];

  useEffect(() => {
    loadConfig();
  }, []);

  async function loadConfig() {
    try {
      const token = localStorage.getItem("admin_token");
      const res = await fetch("/api/admin/config", {
        headers: { Authorization: "Bearer " + (token || "") },
      });
      const data = await res.json();
      if (res.ok && data) setConfig(data);
    } catch {}
  }

  async function handleSave() {
    setSaving(true);
    setMsg("");
    try {
      const token = localStorage.getItem("admin_token");
      const updates: Record<string, string> = {};
      fields.forEach(f => {
        updates[f.key] = config[f.key] || "";
      });
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (token || "") },
        body: JSON.stringify({ updates }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setMsg("Configuracoes salvas com sucesso!");
    } catch (err: any) { setMsg("Erro: " + err.message); }
    finally { setSaving(false); }
  }

  async function handleApplyTheme(themeId: string) {
    setApplyingTheme(themeId);
    setMsg("");
    try {
      const preset = THEME_PRESETS.find((t) => t.id === themeId);
      if (preset) {
        setConfig((prev) => ({
          ...prev,
          cor_fundo: preset.colors.void,
          cor_iron: preset.colors.iron,
          cor_destaque: preset.colors.ember,
          cor_crimson: preset.colors.crimson,
          cor_logo: preset.colors.gold,
          cor_arcane: preset.colors.arcane,
          cor_texto: preset.colors.bone,
        }));
      }
      const token = localStorage.getItem("admin_token");
      const res = await fetch("/api/themes", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (token || "") },
        body: JSON.stringify({ themeId }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setMsg(`Tema "${preset?.nome}" aplicado com sucesso!`);
    } catch (err: any) { setMsg("Erro: " + err.message); }
    finally { setApplyingTheme(""); }
  }

  const previewColor = config.cor_logo || "#ff6600";
  const previewBg = config.cor_fundo || "#0a0a0f";

  return (
    <div>
      <h1 style={{ color: "#fff", fontSize: "24px", marginBottom: "25px" }}>Personalizar Site</h1>

      <div style={{
        background: "#12121f", border: "1px solid #1a1a2e", borderRadius: "10px",
        padding: "20px", marginBottom: "25px"
      }}>
        <h3 style={{ color: "#ff6600", margin: "0 0 5px 0", fontSize: "16px" }}>Templates Visuais</h3>
        <p style={{ color: "#888", fontSize: "12px", margin: "0 0 15px 0" }}>
          Escolha um template para preencher as cores automaticamente. Depois clique em "Salvar Tudo" se quiser ajustar mais alguma coisa.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
          {THEME_PRESETS.map((t) => (
            <div key={t.id} style={{
              border: "1px solid #1a1a2e", borderRadius: "10px", overflow: "hidden",
              background: t.colors.void,
            }}>
              <div style={{ display: "flex" }}>
                {[t.colors.ember, t.colors.gold, t.colors.crimson, t.colors.arcane].map((c, i) => (
                  <div key={i} style={{ flex: 1, height: "10px", background: c }} />
                ))}
              </div>
              <div style={{ padding: "14px" }}>
                <div style={{ color: t.colors.gold, fontWeight: "bold", fontSize: "14px", marginBottom: "4px" }}>{t.nome}</div>
                <div style={{ color: t.colors.boneDim, fontSize: "11px", marginBottom: "12px", minHeight: "32px" }}>{t.descricao}</div>
                <button
                  onClick={() => handleApplyTheme(t.id)}
                  disabled={applyingTheme === t.id}
                  style={{
                    width: "100%", padding: "8px", borderRadius: "6px", border: "none",
                    background: applyingTheme === t.id ? "#333" : t.colors.ember,
                    color: t.colors.void, fontWeight: "bold", fontSize: "12px",
                    cursor: applyingTheme === t.id ? "not-allowed" : "pointer",
                  }}
                >
                  {applyingTheme === t.id ? "Aplicando..." : "Usar este template"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "30px" }}>
        <div>
          {sections.map((section) => (
            <div key={section} style={{
              background: "#12121f", border: "1px solid #1a1a2e", borderRadius: "10px",
              padding: "20px", marginBottom: "20px"
            }}>
              <h3 style={{ color: "#ff6600", margin: "0 0 15px 0", fontSize: "16px" }}>{section}</h3>
              {fields.filter(f => f.section === section).map((field) => (
                <div key={field.key} style={{ marginBottom: "12px" }}>
                  <label style={{ color: "#ccc", fontSize: "13px", display: "block", marginBottom: "3px" }}>
                    {field.label}
                  </label>
                  {field.type === "color" ? (
                    <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                      <input type="color" value={config[field.key] || "#000000"}
                        onChange={(e) => setConfig({...config, [field.key]: e.target.value})}
                        style={{ width: "50px", height: "40px", borderRadius: "6px", border: "1px solid #333", cursor: "pointer", background: "transparent" }} />
                      <input type="text" value={config[field.key] || ""}
                        onChange={(e) => setConfig({...config, [field.key]: e.target.value})}
                        style={{ flex: 1, padding: "8px", borderRadius: "6px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "13px" }} />
                    </div>
                  ) : (
                    <input type={field.type} value={config[field.key] || ""}
                      onChange={(e) => setConfig({...config, [field.key]: e.target.value})}
                      style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #333", background: "#0f0f1a", color: "#fff", fontSize: "13px", boxSizing: "border-box" }} />
                  )}
                  <span style={{ color: "#666", fontSize: "11px", marginTop: "2px", display: "block" }}>{field.desc}</span>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div>
          <div style={{ position: "sticky", top: "25px" }}>
            <h3 style={{ color: "#fff", fontSize: "16px", marginBottom: "15px" }}>Preview</h3>

            <div style={{
              background: previewBg,
              border: "1px solid #1a1a2e",
              borderRadius: "12px",
              overflow: "hidden",
              minHeight: "300px"
            }}>
              <div style={{
                padding: "15px 20px",
                borderBottom: "1px solid #1a1a2e",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <span style={{ color: previewColor, fontWeight: "bold", fontSize: "18px" }}>
                  {config.site_nome || "Mukabum"}
                </span>
                <div style={{ display: "flex", gap: "15px" }}>
                  <span style={{ color: "#666", fontSize: "12px" }}>Inicio</span>
                  <span style={{ color: "#666", fontSize: "12px" }}>Noticias</span>
                  <span style={{ color: "#666", fontSize: "12px" }}>Downloads</span>
                </div>
              </div>

              <div style={{
                padding: "40px 30px",
                textAlign: "center",
                background: "linear-gradient(135deg, " + previewBg + " 0%, " + (config.cor_destaque || "#1a1a2e") + " 100%)"
              }}>
                <h2 style={{
                  color: config.hero_titulo ? "#fff" : previewColor,
                  fontSize: "28px",
                  margin: "0 0 10px 0"
                }}>
                  {config.hero_titulo || "Bem-vindo ao Mukabum"}
                </h2>
                <p style={{ color: "#888", fontSize: "14px", margin: "0 0 20px 0" }}>
                  {config.hero_subtitulo || "O melhor servidor de Mu Online"}
                </p>
                <button style={{
                  padding: "12px 30px",
                  borderRadius: "8px",
                  border: "none",
                  background: config.cor_destaque || "#ff6600",
                  color: "#fff",
                  fontWeight: "bold",
                  cursor: "pointer",
                  fontSize: "14px"
                }}>
                  {config.hero_botao_texto || "Jogue Agora"}
                </button>
              </div>
            </div>

            {config.cor_fundo && (
              <div style={{
                marginTop: "15px",
                padding: "10px",
                borderRadius: "8px",
                background: "rgba(255,255,255,0.03)",
                border: "1px solid #1a1a2e"
              }}>
                <div style={{ color: "#888", fontSize: "12px", marginBottom: "5px" }}>Cores ativas:</div>
                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                  <span style={{ color: "#666", fontSize: "11px" }}>Logo:</span>
                  <span style={{
                    display: "inline-block", width: "20px", height: "20px",
                    borderRadius: "4px", background: previewColor,
                    border: "1px solid #333"
                  }}></span>
                  <span style={{ color: "#666", fontSize: "11px", marginLeft: "10px" }}>Destaque:</span>
                  <span style={{
                    display: "inline-block", width: "20px", height: "20px",
                    borderRadius: "4px", background: config.cor_destaque || "#ff6600",
                    border: "1px solid #333"
                  }}></span>
                  <span style={{ color: "#666", fontSize: "11px", marginLeft: "10px" }}>Fundo:</span>
                  <span style={{
                    display: "inline-block", width: "20px", height: "20px",
                    borderRadius: "4px", background: previewBg,
                    border: "1px solid #333"
                  }}></span>
                </div>
              </div>
            )}

            {config.social_discord && (
              <div style={{
                marginTop: "15px",
                padding: "10px",
                borderRadius: "8px",
                background: "rgba(255,255,255,0.03)",
                border: "1px solid #1a1a2e"
              }}>
                <div style={{ color: "#888", fontSize: "12px" }}>Redes Sociais configuradas:</div>
                <div style={{ color: "#666", fontSize: "11px", marginTop: "5px" }}>
                  {[
                    config.social_discord ? "Discord" : null,
                    config.social_whatsapp ? "WhatsApp" : null,
                    config.social_instagram ? "Instagram" : null,
                    config.social_youtube ? "YouTube" : null,
                  ].filter(Boolean).join(", ") || "Nenhuma"}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ marginTop: "25px" }}>
        {msg && (
          <div style={{
            padding: "10px", borderRadius: "8px", marginBottom: "15px",
            background: msg.startsWith("Erro") ? "rgba(255,68,68,0.1)" : "rgba(76,175,80,0.1)",
            border: "1px solid " + (msg.startsWith("Erro") ? "#ff4444" : "#4CAF50"),
            color: msg.startsWith("Erro") ? "#ff4444" : "#4CAF50", fontSize: "13px"
          }}>{msg}</div>
        )}
        <button onClick={handleSave} disabled={saving} style={{
          padding: "12px 40px", borderRadius: "8px", border: "none",
          background: saving ? "#333" : "#ff6600",
          color: "#fff", cursor: saving ? "not-allowed" : "pointer",
          fontSize: "16px", fontWeight: "bold"
        }}>{saving ? "Salvando..." : "Salvar Tudo"}</button>
      </div>
    </div>
  );
}

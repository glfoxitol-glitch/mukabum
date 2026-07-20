"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

type FieldType = "color" | "text" | "number" | "select" | "boolean";
type Field = { key: string; label: string; description: string; type: FieldType; icon: string; placeholder?: string; options?: string[] };
type Section = { id: string; title: string; subtitle: string; icon: string; fields: Field[] };

const sections: Section[] = [
  { id: "header", title: "Cabeçalho", subtitle: "A primeira impressão e a navegação do site", icon: "▣", fields: [
    { key: "header_color", label: "Cor do cabeçalho", description: "Define a cor de fundo da barra principal do site", type: "color", icon: "▣" },
    { key: "logo_url", label: "Logo do site", description: "Imagem exibida na marca do cabeçalho", type: "text", icon: "◈", placeholder: "https://.../logo.png" },
    { key: "header_height", label: "Altura do cabeçalho", description: "Altura da barra superior em pixels", type: "number", icon: "↕", placeholder: "72" },
    { key: "menu_color", label: "Cor do menu superior", description: "Define a cor de fundo do menu de navegação no topo do site", type: "color", icon: "☰" },
    { key: "menu_text_color", label: "Cor do texto do menu", description: "Cor dos links e itens de navegação", type: "color", icon: "A" },
    { key: "site_title", label: "Título do site", description: "Nome usado ao lado do logo e em áreas de identificação", type: "text", icon: "T", placeholder: "MuKaBum" },
  ] },
  { id: "body", title: "Corpo", subtitle: "Cores da área de conteúdo e dos componentes", icon: "▤", fields: [
    { key: "background_color", label: "Background do site", description: "Cor de fundo principal das páginas", type: "color", icon: "◒" },
    { key: "text_color", label: "Cor do texto", description: "Cor padrão para textos e informações do conteúdo", type: "color", icon: "A" },
    { key: "card_color", label: "Cor dos cards", description: "Fundo de painéis, cartões e blocos de conteúdo", type: "color", icon: "▦" },
    { key: "card_border_color", label: "Borda dos cards", description: "Cor das bordas dos cartões e painéis", type: "color", icon: "□" },
    { key: "card_shadow", label: "Sombra dos cards", description: "Intensidade da sombra abaixo dos cartões", type: "select", icon: "◓", options: ["none", "soft", "strong"] },
    { key: "card_border_radius", label: "Arredondamento dos cards", description: "Raio das bordas dos cartões em pixels", type: "number", icon: "◜", placeholder: "8" },
  ] },
  { id: "hero", title: "Hero", subtitle: "Mensagem principal exibida no topo das páginas", icon: "✦", fields: [
    { key: "hero_title", label: "Título do hero", description: "Título de destaque da apresentação principal", type: "text", icon: "H", placeholder: "Entre para a batalha" },
    { key: "hero_subtitle", label: "Subtítulo do hero", description: "Texto complementar abaixo do título principal", type: "text", icon: "≡", placeholder: "Sua aventura começa aqui" },
    { key: "hero_background_color", label: "Cor de fundo do hero", description: "Cor da área de destaque no topo da página", type: "color", icon: "✦" },
    { key: "hero_height", label: "Altura do hero", description: "Altura da seção principal em pixels", type: "number", icon: "↕", placeholder: "280" },
  ] },
  { id: "footer", title: "Rodapé", subtitle: "Informações exibidas no final do site", icon: "▰", fields: [
    { key: "footer_color", label: "Cor do rodapé", description: "Define a cor de fundo da área inferior do site", type: "color", icon: "▰" },
    { key: "footer_text_color", label: "Cor do texto do rodapé", description: "Cor dos textos e links exibidos no rodapé", type: "color", icon: "A" },
    { key: "footer_text", label: "Texto customizado do rodapé", description: "Mensagem personalizada exibida no rodapé", type: "text", icon: "✎", placeholder: "© 2025 MuKaBum" },
  ] },
  { id: "buttons", title: "Botões", subtitle: "Ações, links e chamadas para jogar", icon: "●", fields: [
    { key: "primary_color", label: "Cor primária", description: "Cor principal de botões, destaques e chamadas para ação", type: "color", icon: "●" },
    { key: "button_hover_color", label: "Cor ao passar o mouse", description: "Cor dos botões quando o cursor estiver sobre eles", type: "color", icon: "⌁" },
    { key: "button_border_color", label: "Cor das bordas", description: "Cor das bordas dos botões e ações", type: "color", icon: "□" },
    { key: "button_border_radius", label: "Arredondamento dos botões", description: "Raio das bordas dos botões em pixels", type: "number", icon: "◜", placeholder: "6" },
    { key: "button_padding", label: "Espaçamento dos botões", description: "Espaçamento interno horizontal e vertical", type: "text", icon: "↔", placeholder: "12px 22px" },
  ] },
  { id: "typography", title: "Tipografia", subtitle: "Famílias, escalas e hierarquia visual", icon: "Aa", fields: [
    { key: "font_family", label: "Fonte principal", description: "Fonte padrão usada nos textos do site", type: "select", icon: "Aa", options: ["Rajdhani", "Inter", "Arial", "system-ui"] },
    { key: "heading_font_family", label: "Fonte dos títulos", description: "Fonte usada em títulos e chamadas de destaque", type: "select", icon: "H", options: ["Cinzel Decorative", "Rajdhani", "Inter", "Georgia"] },
    { key: "body_font_size", label: "Tamanho do texto", description: "Tamanho base dos textos em pixels", type: "number", icon: "T", placeholder: "14" },
    { key: "heading_font_size", label: "Tamanho dos títulos", description: "Tamanho padrão dos títulos em pixels", type: "number", icon: "H", placeholder: "32" },
    { key: "heading_color", label: "Cor dos títulos", description: "Cor visual dos títulos e cabeçalhos", type: "color", icon: "H" },
  ] },
  { id: "social", title: "Redes sociais", subtitle: "Conecte sua comunidade aos canais oficiais", icon: "⌁", fields: [
    { key: "discord_url", label: "Discord", description: "Link do servidor oficial do Discord", type: "text", icon: "◉", placeholder: "https://discord.gg/..." },
    { key: "facebook_url", label: "Facebook", description: "Link da página oficial no Facebook", type: "text", icon: "f", placeholder: "https://facebook.com/..." },
    { key: "instagram_url", label: "Instagram", description: "Link do perfil oficial no Instagram", type: "text", icon: "◎", placeholder: "https://instagram.com/..." },
    { key: "youtube_url", label: "YouTube", description: "Link do canal oficial no YouTube", type: "text", icon: "▶", placeholder: "https://youtube.com/..." },
  ] },
  { id: "server", title: "Servidor", subtitle: "Rates e disponibilidade do servidor", icon: "⌘", fields: [
    { key: "server_name", label: "Nome do servidor", description: "Nome exibido nos indicadores do servidor", type: "text", icon: "⌘", placeholder: "MuKaBum Season 6" },
    { key: "server_rate_exp", label: "Rate de experiência", description: "Multiplicador de experiência exibido no site", type: "text", icon: "✦", placeholder: "1000x" },
    { key: "server_rate_drop", label: "Rate de drop", description: "Multiplicador de drop exibido no site", type: "text", icon: "◈", placeholder: "50%" },
    { key: "server_rate_zen", label: "Rate de zen", description: "Multiplicador de zen exibido no site", type: "text", icon: "¤", placeholder: "100%" },
    { key: "server_online", label: "Servidor online", description: "Indica se o servidor está disponível para os jogadores", type: "boolean", icon: "●" },
    { key: "server_maintenance", label: "Modo manutenção", description: "Exibe um aviso de manutenção no site", type: "boolean", icon: "⚠" },
  ] },
];

const defaults: Record<string, string> = {
  header_color: "#11111c", menu_color: "#0b0b13", menu_text_color: "#d7d0c4", header_height: "72", site_title: "MuKaBum",
  background_color: "#0a0a0f", text_color: "#e8e0d8", card_color: "#12121f", card_border_color: "#282536", card_shadow: "soft", card_border_radius: "8",
  hero_title: "Entre para a batalha", hero_subtitle: "Sua aventura começa aqui.", hero_background_color: "#171326", hero_height: "230",
  footer_color: "#0c0c13", footer_text_color: "#aaa2a0", footer_text: "© 2025 MuKaBum — Todos os direitos reservados.",
  primary_color: "#e8b84b", button_hover_color: "#f4cc6b", button_border_color: "#e8b84b", button_border_radius: "6", button_padding: "12px 22px",
  font_family: "Rajdhani", heading_font_family: "Cinzel Decorative", body_font_size: "14", heading_font_size: "28", heading_color: "#e8b84b",
  server_name: "MuKaBum Season 6", server_rate_exp: "1000x", server_rate_drop: "50%", server_rate_zen: "100%", server_online: "true", server_maintenance: "false",
};

const fallback = (config: Record<string, string>, key: string) => config[key] || defaults[key] || "";
const color = (value: string, backup: string) => /^#[0-9a-f]{3,8}$/i.test(value) ? value : backup;

export default function PersonalizarPage() {
  const [config, setConfig] = useState<Record<string, string>>({});
  const [open, setOpen] = useState("header");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { fetch("/api/admin/config").then(r => r.json()).then(data => setConfig(data)).catch(() => setMessage("Erro ao carregar configurações")); }, []);
  const value = (key: string) => fallback(config, key);
  const update = (key: string, next: string) => setConfig(current => ({ ...current, [key]: next }));
  async function save() {
    setSaving(true); setMessage("");
    try {
      const token = localStorage.getItem("admin_token") || "";
      const res = await fetch("/api/admin/config", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ updates: config }) });
      const data = await res.json(); if (!res.ok) throw new Error(data.error || "Falha ao salvar");
      setMessage("Configurações salvas com sucesso.");
    } catch (error: any) { setMessage(`Erro: ${error.message}`); } finally { setSaving(false); }
  }
  const preview = useMemo(() => ({
    header: color(value("header_color"), defaults.header_color), menu: color(value("menu_color"), defaults.menu_color), menuText: color(value("menu_text_color"), defaults.menu_text_color),
    bg: color(value("background_color"), defaults.background_color), text: color(value("text_color"), defaults.text_color), card: color(value("card_color"), defaults.card_color), border: color(value("card_border_color"), defaults.card_border_color),
    hero: color(value("hero_background_color"), defaults.hero_background_color), footer: color(value("footer_color"), defaults.footer_color), footerText: color(value("footer_text_color"), defaults.footer_text_color), primary: color(value("primary_color"), defaults.primary_color), heading: color(value("heading_color"), defaults.heading_color),
  }), [config]);

  return <div className="customize-page">
    <style jsx>{` .customize-page{color:#f4f0ea;max-width:1440px}.topbar{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin-bottom:22px}.eyebrow{color:#e8b84b;font-size:11px;letter-spacing:.16em;text-transform:uppercase;font-weight:700}.subtitle{color:#8e8990;font-size:13px;margin:7px 0 0}.workspace{display:grid;grid-template-columns:minmax(0,1fr) 390px;gap:22px;align-items:start}.section{background:#12121d;border:1px solid #242234;border-radius:12px;margin-bottom:12px;overflow:hidden}.section-head{width:100%;display:flex;align-items:center;gap:13px;text-align:left;background:transparent;color:#f4f0ea;border:0;padding:17px 18px;cursor:pointer}.section-head:hover{background:#171624}.section-icon{width:34px;height:34px;display:grid;place-items:center;border-radius:9px;background:rgba(232,184,75,.12);color:#e8b84b;font-weight:800}.section-title{font-size:15px;font-weight:700}.section-subtitle{font-size:11px;color:#888390;margin-top:3px}.chevron{margin-left:auto;color:#847d8b;font-size:18px}.fields{border-top:1px solid #242234;padding:17px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.field{min-width:0}.field-label{display:flex;align-items:center;gap:8px;color:#e2dfe0;font-size:13px;font-weight:600;margin-bottom:5px}.field-icon{color:#e8b84b;width:17px;text-align:center}.field-help{color:#77737d;font-size:11px;line-height:1.4;min-height:30px;margin-bottom:7px}.control{width:100%;box-sizing:border-box;padding:10px 11px;border-radius:7px;border:1px solid #333044;background:#0c0c14;color:#f4f0ea;font:inherit;font-size:13px;outline:none}.control:focus{border-color:#e8b84b;box-shadow:0 0 0 2px rgba(232,184,75,.12)}.color-control{display:flex;align-items:center;gap:9px}.color-picker{width:42px;height:36px;padding:3px;border-radius:7px;border:1px solid #3b354a;background:#0c0c14;cursor:pointer}.color-value{flex:1}.preview-wrap{position:sticky;top:18px}.preview-label{display:flex;justify-content:space-between;align-items:center;margin:0 0 9px;color:#d9d4d5;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.1em}.live{color:#55d98b;font-size:10px;letter-spacing:.05em}.site-preview{border:1px solid #332d42;border-radius:12px;overflow:hidden;background:${preview.bg};box-shadow:0 18px 45px rgba(0,0,0,.25)}.pv-header{min-height:${Math.max(48,Math.min(100,Number(value("header_height")) || 72))}px;background:${preview.header};display:flex;align-items:center;padding:0 18px;gap:14px}.pv-logo{width:34px;height:34px;border-radius:7px;object-fit:contain;background:rgba(255,255,255,.08)}.pv-brand{font-family:${JSON.stringify(value("heading_font_family"))},serif;color:${preview.heading};font-weight:700;font-size:14px}.pv-menu{margin-left:auto;display:flex;gap:12px;color:${preview.menuText};font-size:11px}.pv-hero{min-height:${Math.max(100,Math.min(340,Number(value("hero_height")) || 230))}px;background:linear-gradient(135deg,${preview.hero},${preview.bg});padding:25px 20px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center}.pv-kicker{font-size:10px;color:${preview.primary};letter-spacing:.15em;text-transform:uppercase}.pv-title{font-family:${JSON.stringify(value("heading_font_family"))},serif;color:${preview.heading};font-size:${Math.max(18,Math.min(48,Number(value("heading_font_size")) || 28))}px;margin:7px 0}.pv-subtitle{color:${preview.text};font-size:12px;opacity:.8}.pv-button{align-self:flex-start;margin-top:16px;background:${preview.primary};border:1px solid ${color(value("button_border_color"),preview.primary)};border-radius:${Number(value("button_border_radius")) || 6}px;padding:${value("button_padding") || "10px 18px"};color:#16120b;font-size:11px;font-weight:700}.pv-cards{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;padding:18px}.pv-card{background:${preview.card};border:1px solid ${preview.border};border-radius:${Number(value("card_border_radius")) || 8}px;padding:14px;min-height:76px}.pv-card strong{display:block;color:${preview.heading};font-size:13px;margin-bottom:6px}.pv-card span{color:${preview.text};font-size:11px;opacity:.75}.pv-footer{background:${preview.footer};color:${preview.footerText};padding:17px 18px;font-size:10px;text-align:center}.actions{display:flex;align-items:center;gap:15px;margin-top:18px}.save{border:0;border-radius:8px;padding:12px 25px;background:#e8b84b;color:#17120a;font-weight:800;cursor:pointer}.save:disabled{opacity:.5;cursor:wait}.message{font-size:12px}.success{color:#55d98b}.error{color:#f07878}@media(max-width:980px){.workspace{grid-template-columns:1fr}.preview-wrap{position:relative;top:0;order:-1}.site-preview{max-width:560px}.fields{grid-template-columns:1fr}}@media(max-width:560px){.topbar{display:block}.fields{padding:13px}.pv-menu{display:none}} `}</style>
    <div className="topbar"><div><div className="eyebrow">Painel de identidade visual</div><h1 style={{ fontSize: 25, margin: "6px 0 0" }}>Personalizar site</h1><p className="subtitle">Ajuste a aparência do site e acompanhe o resultado em tempo real.</p></div><div className="actions"><button className="save" onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar configurações"}</button></div></div>
    <div className="workspace"><div>{sections.map(section => <section className="section" key={section.id}><button className="section-head" onClick={() => setOpen(open === section.id ? "" : section.id)} aria-expanded={open === section.id}><span className="section-icon">{section.icon}</span><span><span className="section-title">{section.title}</span><span className="section-subtitle">{section.subtitle}</span></span><span className="chevron">{open === section.id ? "⌃" : "⌄"}</span></button>{open === section.id && <div className="fields">{section.fields.map(field => <FieldEditor key={field.key} field={field} value={value(field.key)} update={update} />)}</div>}</section>)}<div className="actions"><button className="save" onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar configurações"}</button>{message && <span className={`message ${message.startsWith("Erro") ? "error" : "success"}`}>{message}</span>}</div></div><aside className="preview-wrap"><div className="preview-label"><span>Preview ao vivo</span><span className="live">● Atualizado agora</span></div><div className="site-preview"><div className="pv-header">{value("logo_url") ? <img className="pv-logo" src={value("logo_url")} alt="Logo" /> : <div className="pv-logo" style={{ display: "grid", placeItems: "center", color: preview.heading, fontWeight: 800 }}>M</div>}<span className="pv-brand">{value("site_title") || "MuKaBum"}</span><nav className="pv-menu"><span>Início</span><span>Notícias</span><span>Ranking</span></nav></div><div className="pv-hero"><span className="pv-kicker">Servidor online</span><strong className="pv-title">{value("hero_title") || "Entre para a batalha"}</strong><span className="pv-subtitle">{value("hero_subtitle") || "Sua aventura começa aqui."}</span><button className="pv-button">Jogar agora</button></div><div className="pv-cards"><div className="pv-card"><strong>Comunidade</strong><span>Faça parte da nossa guilda.</span></div><div className="pv-card"><strong>Servidor</strong><span>{value("server_rate_exp") || "1000x"} experiência</span></div></div><footer className="pv-footer">{value("footer_text") || "© 2025 MuKaBum"}</footer></div><div style={{ color: "#77737d", fontSize: 11, lineHeight: 1.5, marginTop: 10 }}>Este preview representa a estrutura visual do site. As alterações ficam públicas após salvar.</div></aside></div>
  </div>;
}

function FieldEditor({ field, value, update }: { field: Field; value: string; update: (key: string, value: string) => void }) {
  const shared: CSSProperties = { fontFamily: "inherit" };
  let input: ReactNode;
  if (field.type === "color") input = <div className="color-control"><input className="color-picker" type="color" value={/^#[0-9a-f]{3,8}$/i.test(value) ? value : "#888888"} onChange={e => update(field.key, e.target.value)} aria-label={field.label} /><input className="control color-value" type="text" value={value} onChange={e => update(field.key, e.target.value)} placeholder="#000000" style={shared} /></div>;
  else if (field.type === "select") input = <select className="control" value={value} onChange={e => update(field.key, e.target.value)}>{field.options?.map(option => <option key={option} value={option}>{option}</option>)}</select>;
  else if (field.type === "boolean") input = <select className="control" value={value || "false"} onChange={e => update(field.key, e.target.value)}><option value="true">Ativado</option><option value="false">Desativado</option></select>;
  else input = <input className="control" type={field.type} min={field.type === "number" ? 0 : undefined} value={value} onChange={e => update(field.key, e.target.value)} placeholder={field.placeholder} style={shared} />;
  return <label className="field"><span className="field-label"><span className="field-icon">{field.icon}</span>{field.label}</span><span className="field-help">{field.description}</span>{input}</label>;
}

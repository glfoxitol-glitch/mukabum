import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';
import { getServerStats, getEvents } from '@/lib/data';

export const revalidate = 60;

export default async function InformacoesPage() {
  const [stats, events] = await Promise.all([getServerStats(), getEvents()]);

  const SERVER_INFO = [
    { label: 'Versão',               value: 'Season 6 · Takumi' },
    { label: 'EXP Rate',             value: '999x' },
    { label: 'Drop Rate',            value: '40%' },
    { label: 'Limite de conexões',   value: '3 contas/IP' },
    { label: 'Criação de MG / DL',   value: 'Level 1' },
    { label: 'PvP',                  value: 'Full Status + Build' },
    { label: 'Reset mínimo',         value: 'Level 400' },
    { label: 'Zen Drop',             value: 'Normal' },
    { label: 'Master EXP',           value: 'Ativo' },
    { label: 'Bug Bless',            value: 'Desativado' },
  ];

  const COMMANDS = [
    { cmd: '/reset',    desc: 'Realiza o reset do personagem (level 400 mínimo)' },
    { cmd: '/addstr',   desc: 'Adiciona pontos de Strength (/addstr 100)' },
    { cmd: '/addagi',   desc: 'Adiciona pontos de Agility' },
    { cmd: '/addvit',   desc: 'Adiciona pontos de Vitality' },
    { cmd: '/addene',   desc: 'Adiciona pontos de Energy' },
    { cmd: '/addcmd',   desc: 'Adiciona pontos de Command (Dark Lord)' },
    { cmd: '/post',     desc: 'Envia mensagem global (/post mensagem)' },
    { cmd: '/pkclear',  desc: 'Limpa o status PK do personagem' },
    { cmd: '/move',     desc: 'Teleporta para um mapa (/move lorencia)' },
  ];

  return (
    <>
      <Nav active="/informacoes" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">📋 Informações</h1>
          <p className="page-sub">Tudo que você precisa saber sobre o MuKaBum</p>
        </div>
      </div>

      <div className="wrap page-body">
        <div className="info-grid">

          {/* ── Coluna esquerda ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Estatísticas ao vivo */}
            <Frame glow="ember" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(232,184,75,.12)' }}>
                <span className="rune" style={{ fontSize: 13, color: 'var(--ember)' }}>⚡ Estatísticas ao Vivo</span>
              </div>
              <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 0 }}>
                <div className="kv-row">
                  <span className="kv-key">Jogadores Online</span>
                  <span className="kv-val" style={{ color: '#4ade80' }}>{stats.online ? '🟢 Online' : '🔴 Offline'}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Total de Contas</span>
                  <span className="kv-val mono">{stats.totalAccounts.toLocaleString('pt-BR')}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Status do Servidor</span>
                  <span className={`pill ${stats.online ? 'pill-on' : 'pill-off'}`}>{stats.online ? 'Online' : 'Offline'}</span>
                </div>
              </div>
            </Frame>

            {/* Configurações */}
            <Frame glow="gold" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(232,184,75,.12)' }}>
                <span className="rune" style={{ fontSize: 13, color: 'var(--gold)' }}>⚙️ Configurações do Servidor</span>
              </div>
              <div className="kv-list" style={{ padding: '0 18px' }}>
                {SERVER_INFO.map((item) => (
                  <div className="kv-row" key={item.label}>
                    <span className="kv-key">{item.label}</span>
                    <span className="kv-val">{item.value}</span>
                  </div>
                ))}
              </div>
            </Frame>
          </div>

          {/* ── Coluna direita ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Horários de eventos */}
            <Frame glow="arcane" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(232,184,75,.12)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="rune" style={{ fontSize: 13, color: 'var(--arcane)' }}>⏰ Horários de Eventos</span>
                <a href="/eventos" style={{ fontSize: 11.5, color: 'var(--arcane)' }}>Ver todos →</a>
              </div>
              <div style={{ padding: '10px 18px', display: 'flex', flexDirection: 'column', gap: 0 }}>
                {events.slice(0, 6).map((e) => (
                  <div className="kv-row" key={e.id}>
                    <span className="kv-key">{e.name}</span>
                    <span className="kv-val mono" style={{ fontSize: 12 }}>{e.times.join(' · ')}</span>
                  </div>
                ))}
                {events.length === 0 && <p style={{ color: 'var(--bone-dim)', fontSize: 13, padding: '8px 0' }}>Nenhum evento cadastrado ainda.</p>}
              </div>
            </Frame>

            {/* Comandos */}
            <Frame glow="ember" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(232,184,75,.12)' }}>
                <span className="rune" style={{ fontSize: 13, color: 'var(--ember)' }}>💻 Comandos do Jogo</span>
              </div>
              <div style={{ padding: '0 18px' }}>
                {COMMANDS.map((c) => (
                  <div className="cmd-row" key={c.cmd}>
                    <span className="cmd-code mono">{c.cmd}</span>
                    <span className="cmd-desc">{c.desc}</span>
                  </div>
                ))}
              </div>
            </Frame>
          </div>

        </div>

        {/* Links rápidos */}
        <div className="sec-label"><div className="bar"></div><h2 className="rune">Links Rápidos</h2><div className="rule"></div><span className="diamond"></span></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
          {[
            { href: '/downloads', icon: '⬇️', label: 'Download do Cliente' },
            { href: '/rankings',  icon: '🏆', label: 'Rankings' },
            { href: '/eventos',   icon: '⚔️', label: 'Eventos & Horários' },
            { href: '/cadastro',  icon: '👤', label: 'Criar Conta' },
            { href: '/marketplace', icon: '🛒', label: 'Marketplace' },
            { href: '/minha-conta', icon: '🎫', label: 'Suporte / Tickets' },
          ].map((l) => (
            <a key={l.href} href={l.href} className="dash-shortcut" style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
              <span style={{ fontSize: 20 }}>{l.icon}</span>{l.label}
            </a>
          ))}
        </div>
      </div>
      <Footer />
    </>
  );
}

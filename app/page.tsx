import Link from 'next/link';
import Nav from './components/Nav';
import Footer from './components/Footer';
import Frame from './components/Frame';
import EpicHero from './components/EpicHero';
import LoginForm from './components/LoginForm';
import LogoutButton from './components/LogoutButton';
import TopDonate from './components/TopDonate';
import TopClasseMUFC from './components/TopClasseMUFC';
import CastleSiege from './components/CastleSiege';
import WarDevias from './components/WarDevias';
import Ranking3D from './components/Ranking3D';
import RouletteHome from './components/RouletteHome';
import { getServerStats, getTopResets, getTopPvP, getTopGuilds, getRecentDrops } from '@/lib/data';
import { loadTheme } from '@/lib/theme';
import { getSession } from '@/lib/session';

export const revalidate = 30;

const SOURCE_COLOR: Record<string, string> = {
  Drop:   '#4ade80',
  Roleta: '#e8b84b',
  Evento: '#22d3ee',
  Boss:   '#ff5a1f',
};

export default async function HomePage() {
  const [stats, resets, pvp, guilds, drops, theme, session] = await Promise.all([
    getServerStats(),
    getTopResets(3),
    getTopPvP(3),
    getTopGuilds(3),
    // getSlides(),
    getRecentDrops(8),
    loadTheme(),
    getSession(),
  ]);

  return (
    <>
      <Nav active="/" />

      {/* ── HERO ── */}

      <EpicHero stats={stats} hero={theme.hero} />


      {/* ── TOP 3 RANKING EM 3D ── */}
      <Ranking3D />

      {/* ── CONTEÚDO ── */}
      <div className="wrap">

        {/* Castle Siege & War Devias */}
        <div className="siege-war-grid" style={{ marginTop: 20 }}>
          <CastleSiege />
          <WarDevias />
        </div>

        {/* Painel de login */}

        <div className="home-grid-2col">

          {/* Rankings */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Frame glow="gold" hoverable className="rank-card">
              <div className="rank-card-title rune">🔄 Top Resets</div>
              {resets.map((r) => (
                <div className={`rank-row ${r.pos === 1 ? 'top' : ''}`} key={r.pos}>
                  <div className="rank-left"><span className={`rank-pos ${r.pos === 1 ? 'gold' : ''}`}>#{r.pos}</span>
                    <div><div className="rank-name">{r.name}</div><div className="rank-class">{r.klass}</div></div></div>
                  <span className="rank-value mono">{r.value.toLocaleString('pt-BR')}</span>
                </div>
              ))}
              <a href="/rankings" className="home-rank-link rune">Ver ranking completo →</a>
            </Frame>
            <Frame glow="crimson" hoverable className="rank-card">
              <div className="rank-card-title rune">⚔️ Top PvP</div>
              {pvp.map((r) => (
                <div className={`rank-row ${r.pos === 1 ? 'top' : ''}`} key={r.pos}>
                  <div className="rank-left"><span className={`rank-pos ${r.pos === 1 ? 'gold' : ''}`}>#{r.pos}</span>
                    <div><div className="rank-name">{r.name}</div><div className="rank-class">{r.klass}</div></div></div>
                  <span className="rank-value mono">{r.value.toLocaleString('pt-BR')}</span>
                </div>
              ))}
              <a href="/rankings" className="home-rank-link rune">Ver ranking completo →</a>
            </Frame>
            <Frame glow="arcane" hoverable className="rank-card">
              <div className="rank-card-title rune">🛡️ Top Guilds</div>
              {guilds.length > 0 ? guilds.map((r) => (
                <div className={`rank-row ${r.pos === 1 ? 'top' : ''}`} key={r.pos}>
                  <div className="rank-left"><span className={`rank-pos ${r.pos === 1 ? 'gold' : ''}`}>#{r.pos}</span>
                    <div><div className="rank-name">{r.name}</div><div className="rank-class">{r.klass}</div></div></div>
                  <span className="rank-value mono">{r.value.toLocaleString('pt-BR')}</span>
                </div>
              )) : <p style={{ fontSize: 13, color: 'var(--bone-dim)', padding: '8px 0' }}>Nenhuma guild registrada ainda.</p>}
              <a href="/rankings" className="home-rank-link rune">Ver ranking completo →</a>
            </Frame>
          </div>

          {/* Drops Recentes */}
          <Frame glow="ember">
            <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(232,184,75,.12)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="rune" style={{ fontSize: 14, color: 'var(--ember)' }}>⚡ Drops Recentes</span>
              <span className="dot-live" style={{ marginRight: 0 }}></span>
            </div>
            <div style={{ padding: '10px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {drops.map((d, i) => (
                <div key={i} className="drop-row">
                  <span className="drop-player">{d.player}</span>
                  <span style={{ fontSize: 12, color: 'var(--bone-dim)', margin: '0 6px' }}>ganhou</span>
                  <span className="drop-item">{d.item}</span>
                  <span className="drop-source" style={{ color: SOURCE_COLOR[d.source] ?? '#888' }}>({d.source})</span>
                </div>
              ))}
              {drops.length === 0 && <p style={{ color: 'var(--bone-dim)', fontSize: 13, padding: '12px 0' }}>Aguardando drops...</p>}
            </div>
          </Frame>
        </div>

        {/* Top Doadores & MUFC */}
        <div className="home-grid-2col" style={{ marginTop: 16 }}>
          <TopDonate />
          <TopClasseMUFC />
        </div>

        {/* ── ROLETA DA SORTE ── */}
        <RouletteHome />

        {/* ── POR QUE JOGAR ── */}
        <div className="sec-label"><div className="bar"></div><h2 className="rune">Por que jogar MuKaBum</h2><div className="rule"></div><span className="diamond"></span></div>
        <div className="feat-grid">
          <Frame glow="ember" hoverable className="feat-card">
            <div className="feat-icon">⚔️</div><div className="feat-title">PvP Balanceado</div>
            <div className="feat-desc">Sem classe quebrada, sem item OP escondido. Toda a economia foi pensada pra durar.</div>
          </Frame>
          <Frame glow="arcane" hoverable className="feat-card">
            <div className="feat-icon">🎯</div><div className="feat-title">Eventos Diários</div>
            <div className="feat-desc">Blood Castle, Devil Square, Golden Invasion e mais — todos os dias, sem falta.</div>
          </Frame>
          <Frame glow="gold" hoverable className="feat-card">
            <div className="feat-icon">🛡️</div><div className="feat-title">Suporte Ativo</div>
            <div className="feat-desc">GMs de verdade, respondendo rápido — sem bot genérico te enrolando.</div>
          </Frame>
        </div>

        {/* ── PRÓXIMOS EVENTOS ── */}
        <div className="sec-label"><div className="bar"></div><h2 className="rune">Próximos Eventos</h2><div className="rule"></div><span className="diamond"></span></div>
        <div className="events-grid">
          <Frame glow="ember" hoverable className="event-card">
            <div className="event-head"><span className="event-icon">🏰</span><div><div className="event-name">Blood Castle</div><div className="event-time">Horário: 02:00</div></div></div>
            <div className="countdown-box"><div className="countdown-row mono">
              <div><div className="countdown-num">00</div><div className="countdown-unit">h</div></div><div className="countdown-sep">:</div>
              <div><div className="countdown-num">25</div><div className="countdown-unit">min</div></div><div className="countdown-sep">:</div>
              <div><div className="countdown-num">10</div><div className="countdown-unit">seg</div></div>
            </div></div>
          </Frame>
          <Frame glow="crimson" hoverable className="event-card">
            <div className="event-head"><span className="event-icon">😈</span><div><div className="event-name">Devil Square</div><div className="event-time">Horário: 02:30</div></div></div>
            <div className="countdown-box"><div className="countdown-row mono">
              <div><div className="countdown-num">00</div><div className="countdown-unit">h</div></div><div className="countdown-sep">:</div>
              <div><div className="countdown-num">55</div><div className="countdown-unit">min</div></div><div className="countdown-sep">:</div>
              <div><div className="countdown-num">10</div><div className="countdown-unit">seg</div></div>
            </div></div>
          </Frame>
          <Frame glow="gold" hoverable className="event-card">
            <div className="event-head"><span className="event-icon">👑</span><div><div className="event-name">Golden Invasion</div><div className="event-time">Horário: 03:00</div></div></div>
            <div className="countdown-box"><span className="rune" style={{ color: '#facc15', fontSize: 12 }}>Começando em breve!</span></div>
          </Frame>
        </div>

      </div>
      <Footer />
    </>
  );
}

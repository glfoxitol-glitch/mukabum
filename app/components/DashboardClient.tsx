'use client';

import { useState } from 'react';
import type { Ticket, Message, MyCharacter, Transaction } from '@/lib/data';
import TicketList from './TicketList';

type Tab = 'dados' | 'personagens' | 'mensagens' | 'indicacao' | 'conquistas' | 'transacoes' | 'tickets';

interface Achievement    { id: number; name: string; description: string }
interface IndicationGoal { id: number; goal: number; amount: number; coin: string }

interface Props {
  username: string;
  messages: Message[];
  tickets: Ticket[];
  achievements: Achievement[];
  myAchievements: number[];
  indicationCount: number;
  indicationGoals: IndicationGoal[];
  characters: MyCharacter[];
  transactions: Transaction[];
}

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'dados',       icon: '👤', label: 'Meus Dados'  },
  { id: 'personagens', icon: '⚔️', label: 'Personagens' },
  { id: 'mensagens',   icon: '✉️', label: 'Mensagens'   },
  { id: 'indicacao',   icon: '🔗', label: 'Indicação'   },
  { id: 'conquistas',  icon: '🏆', label: 'Conquistas'  },
  { id: 'transacoes',  icon: '💰', label: 'Transações'  },
  { id: 'tickets',     icon: '🎫', label: 'Tickets'     },
];

const CLASS_COLOR: Record<string, string> = {
  'Blade Knight': '#ff5a1f', 'Blade Master': '#ff5a1f',
  'Soul Master': '#22d3ee',  'Grand Master': '#22d3ee',
  'Muse Elf': '#4ade80',     'High Elf': '#4ade80',
  'Duel Master': '#e8b84b',  'Magic Gladiator': '#e8b84b',
  'Lord Emperor': '#c084fc', 'Dark Lord': '#c084fc',
  'Rage Fighter': '#f87171',
};

const TX_ICON: Record<string, string> = {
  doacao: '💰', compra: '🛒', bonus: '🎁', ajuste: '📋', marketplace: '🏪',
};
const TX_COLOR: Record<string, string> = {
  doacao: '#4ade80', compra: '#ff5a1f', bonus: '#e8b84b', ajuste: '#22d3ee', marketplace: '#c084fc',
};

export default function DashboardClient({
  username, messages, tickets, achievements, myAchievements,
  indicationCount, indicationGoals, characters, transactions,
}: Props) {
  const [tab, setTab] = useState<Tab>('dados');

  return (
    <div className="dashboard-layout">
      <nav className="dashboard-sidebar">
        {TABS.map((t) => (
          <button key={t.id} className={`dash-tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            <span className="dash-tab-icon">{t.icon}</span>
            <span className="dash-tab-label">{t.label}</span>
          </button>
        ))}
      </nav>

      <div className="dashboard-body">

        {/* MEUS DADOS */}
        {tab === 'dados' && (
          <div className="dash-section">
            <h2 className="dash-title carved">Meus Dados</h2>
            <div className="dash-card">
              <div className="dash-row"><span className="dash-key">Usuário</span><span className="dash-val mono">{username}</span></div>
              <div className="dash-row"><span className="dash-key">Status</span><span className="pill pill-on">Ativa</span></div>
              <div className="dash-row"><span className="dash-key">Personagens</span><span className="dash-val">{characters.length}</span></div>
            </div>
            <div className="dash-card" style={{ marginTop: 16 }}>
              <div className="dash-card-head rune">Segurança</div>
              <div className="dash-row">
                <div>
                  <div style={{ fontSize: 13.5, color: 'var(--bone)', fontWeight: 600 }}>Senha</div>
                  <div style={{ fontSize: 12, color: 'var(--bone-dim)' }}>Altere sua senha de acesso ao jogo</div>
                </div>
                <a href="/minha-conta/alterar-senha" className="dash-btn">Alterar</a>
              </div>
            </div>
            <div className="dash-card" style={{ marginTop: 16 }}>
              <div className="dash-card-head rune">Acesso Rápido</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 4 }}>
                {[
                  { href: '/rankings',    label: '🏅 Rankings'    },
                  { href: '/marketplace', label: '🛒 Marketplace' },
                  { href: '/downloads',   label: '⬇️ Downloads'  },
                  { href: '/eventos',     label: '⚔️ Eventos'    },
                  { href: '/campanhas',   label: '🎯 Campanhas'   },
                  { href: '/sorteios',    label: '🎟️ Sorteios'   },
                ].map((l) => (
                  <a key={l.href} href={l.href} className="dash-shortcut">{l.label}</a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PERSONAGENS */}
        {tab === 'personagens' && (
          <div className="dash-section">
            <h2 className="dash-title carved">Meus Personagens</h2>
            {characters.length === 0 ? (
              <div className="dash-empty">
                <div style={{ fontSize: 40, marginBottom: 10 }}>⚔️</div>
                <div>Nenhum personagem encontrado.</div>
                <div style={{ fontSize: 12, marginTop: 6 }}>Entre no jogo e crie seu primeiro personagem.</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {characters.map((c, i) => (
                  <div key={i} className="dash-card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{
                      width: 48, height: 48, borderRadius: 4, flexShrink: 0,
                      border: `1px solid ${CLASS_COLOR[c.klass] ?? 'rgba(232,184,75,.3)'}`,
                      background: 'rgba(255,255,255,.04)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
                    }}>⚔️</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                        <span style={{ fontWeight: 700, color: 'var(--bone)', fontSize: 15 }}>{c.name}</span>
                        
                      </div>
                      <span style={{ fontSize: 12, color: CLASS_COLOR[c.klass] ?? 'var(--bone-dim)' }}>{c.klass}</span>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: 13, color: 'var(--bone-dim)' }}>Level <b style={{ color: 'var(--bone)' }}>{c.level}</b></div>
                      <div style={{ fontSize: 13, color: 'var(--bone-dim)' }}>Resets <b style={{ color: 'var(--gold)' }}>{c.resets}</b></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MENSAGENS */}
        {tab === 'mensagens' && (
          <div className="dash-section">
            <h2 className="dash-title carved">Mensagens</h2>
            {messages.length === 0 ? (
              <div className="dash-empty">Nenhuma mensagem recebida ainda.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {messages.map((m) => (
                  <div key={m.id} className="dash-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontWeight: 700, color: 'var(--bone)' }}>{m.title}</span>
                      <span style={{ fontSize: 11, color: 'var(--bone-dim)' }}>{new Date(m.createDate).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--bone-dim)', margin: 0 }}>{m.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* INDICAÇÃO */}
        {tab === 'indicacao' && (
          <div className="dash-section">
            <h2 className="dash-title carved">Indicação de Amigos</h2>
            <p style={{ color: 'var(--bone-dim)', fontSize: 13.5, marginBottom: 20 }}>
              Compartilhe seu link e ganhe recompensas por cada amigo que se cadastrar.
            </p>
            <div className="dash-card" style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, color: 'var(--bone-dim)', marginBottom: 6 }}>Seu link de indicação</div>
              <div className="mono" style={{ fontSize: 13, color: 'var(--gold)', wordBreak: 'break-all' }}>
                https://mukabum.com/cadastro?ref={username}
              </div>
              <div style={{ marginTop: 12, fontSize: 13, color: 'var(--bone)' }}>
                Amigos indicados: <b className="mono" style={{ color: 'var(--gold)' }}>{indicationCount}</b>
              </div>
            </div>
            <div className="dash-card-head rune" style={{ marginBottom: 10 }}>Metas</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {indicationGoals.map((g) => (
                <div key={g.id} className="dash-card" style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  borderColor: indicationCount >= g.goal ? 'rgba(232,184,75,.4)' : undefined,
                  background: indicationCount >= g.goal ? 'rgba(232,184,75,.06)' : undefined,
                }}>
                  <span style={{ fontSize: 13.5, color: 'var(--bone)' }}>
                    {indicationCount >= g.goal ? '✅ ' : '🔒 '}{g.goal} indicações
                  </span>
                  <span className="mono" style={{ color: 'var(--gold)', fontWeight: 700 }}>{g.amount} {g.coin}</span>
                </div>
              ))}
              {indicationGoals.length === 0 && <div className="dash-empty">Nenhuma meta cadastrada ainda.</div>}
            </div>
          </div>
        )}

        {/* CONQUISTAS */}
        {tab === 'conquistas' && (
          <div className="dash-section">
            <h2 className="dash-title carved">Conquistas</h2>
            <p style={{ color: 'var(--bone-dim)', fontSize: 13.5, marginBottom: 20 }}>
              {myAchievements.length} de {achievements.length} desbloqueadas
            </p>
            <div className="dash-achievements-grid">
              {achievements.map((a) => {
                const unlocked = myAchievements.includes(a.id);
                return (
                  <div key={a.id} className="dash-achievement" style={{ opacity: unlocked ? 1 : 0.45 }}>
                    <div style={{ fontSize: 28, marginBottom: 8 }}>{unlocked ? '🏆' : '🔒'}</div>
                    <div style={{ fontWeight: 700, color: 'var(--bone)', marginBottom: 4, fontSize: 13 }}>{a.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--bone-dim)' }}>{a.description}</div>
                  </div>
                );
              })}
              {achievements.length === 0 && (
                <div className="dash-empty" style={{ gridColumn: '1/-1' }}>Nenhuma conquista disponível ainda.</div>
              )}
            </div>
          </div>
        )}

        {/* TRANSAÇÕES */}
        {tab === 'transacoes' && (
          <div className="dash-section">
            <h2 className="dash-title carved">Histórico de Transações</h2>
            <p style={{ color: 'var(--bone-dim)', fontSize: 13, marginBottom: 16 }}>
              Doações, compras, bônus e ajustes administrativos.
            </p>
            {transactions.length === 0 ? (
              <div className="dash-empty">Nenhuma transação registrada ainda.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {transactions.map((t) => (
                  <div key={t.id} className="dash-card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '13px 16px' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 3, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, background: 'rgba(255,255,255,.04)' }}>
                      {TX_ICON[t.type] ?? '📋'}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, color: 'var(--bone)', fontWeight: 600, marginBottom: 2 }}>{t.description}</div>
                      <div style={{ fontSize: 11, color: 'var(--bone-dim)' }}>
                        {new Date(t.createDate).toLocaleDateString('pt-BR')} · {t.type}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, color: TX_COLOR[t.type] ?? 'var(--bone)' }}>
                        +{t.amount} {t.coin}
                      </div>
                      <div style={{ fontSize: 11, color: t.status === 'approved' ? '#4ade80' : 'var(--bone-dim)' }}>
                        {t.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TICKETS */}
        {tab === 'tickets' && (
          <div className="dash-section">
            <h2 className="dash-title carved">Suporte & Tickets</h2>
            <div className="dash-card">
              <TicketList initialTickets={tickets} />
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

import Link from 'next/link';
import { getSession } from '@/lib/session';
import { loadTheme } from '@/lib/theme';
import LogoutButton from './LogoutButton';
import NavMobile from './NavMobile';
import MuKaBumLogo from './MuKaBumLogo';

const LINKS = [
  { href: '/', label: 'Início' },
  { href: '/informacoes', label: 'Informações' },
  { href: '/rankings', label: 'Rankings' },
  { href: '/downloads', label: 'Downloads' },
  { href: '/campanhas', label: 'Campanhas' },
  { href: '/guias', label: 'Guias' },
  { href: '/noticias', label: 'Notícias' },
];

const COMUNIDADE_LINKS = [
  { href: '/videos', label: 'Vídeos' },
  { href: '/streamers', label: 'Streamers' },
  { href: '/hall-da-fama', label: 'Hall da Fama' },
  { href: '/patentes', label: 'Patentes' },
  { href: '/eventos', label: 'Eventos' },
  { href: '/enquetes', label: 'Enquete' },
  { href: '/bugs', label: 'Bug Tracker' },
  { href: '/itens', label: 'Catálogo de Itens' },
  { href: '/conquistas', label: 'Conquistas' },
];

const LOJAS_LINKS = [
  { href: '/marketplace', label: 'Marketplace' },
  { href: '/loja', label: 'Loja de Itens' },
  { href: '/mercado-direto', label: 'Mercado Direto' },
  { href: '/mercado-contas', label: 'Mercado de Contas' },
  { href: '/lootbox', label: 'Caixas Surpresa' },
  { href: '/sorteios', label: 'Sorteios' },
  { href: '/leilao', label: 'Leilão' },
  { href: '/workshop', label: 'Oficina de Itens' },
  { href: '/pacotes', label: 'Pacotes' },
  { href: '/cambio', label: 'Câmbio' },
  { href: '/resgate', label: 'Resgate' }, { href: '/saldo', label: 'Saldo' }, { href: '/saque', label: 'Saque' },
];

export default async function Nav({ active }: { active?: string }) {
  const [session, theme] = await Promise.all([getSession(), loadTheme()]);

  return (
    <>
      <div className="topbar"></div>
      <nav>
        <div className="nav-inner">
          <div className="nav-left">
            <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
              <MuKaBumLogo size={72} src={theme.logoUrl || undefined} alt={theme.siteName} className="nav-logo" priority />
            </Link>
            <div className="nav-links rune">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} className={active === l.href ? 'active' : ''}>
                  {l.label}
                </Link>
              ))}
              <div className="nav-drop">
                <Link href="#" className={COMUNIDADE_LINKS.some((l) => l.href === active) ? 'active' : ''}>
                  Comunidade ▾
                </Link>
                <div className="nav-drop-menu">
                  <div className="nav-drop-panel">
                    {COMUNIDADE_LINKS.map((l) => (
                      <Link key={l.href} href={l.href}>{l.label}</Link>
                    ))}
                  </div>
                </div>
              </div>
              <div className="nav-drop">
                <Link href="#" className={LOJAS_LINKS.some((l) => l.href === active) ? 'active' : ''}>
                  Lojas ▾
                </Link>
                <div className="nav-drop-menu">
                  <div className="nav-drop-panel">
                    {LOJAS_LINKS.map((l) => (
                      <Link key={l.href} href={l.href}>{l.label}</Link>
                    ))}
                  </div>
                </div>
              </div>
              <Link href="/cadastro" className={active === '/cadastro' ? 'active' : ''}>
                Cadastro
              </Link>
            </div>
          </div>
          {session ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Link href="/minha-conta" className="btn-fire rune">
                Minha Conta
              </Link>
              <LogoutButton />
              <NavMobile />
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Link href="/login" className="btn-fire rune">
                Entrar
              </Link>
              <NavMobile />
            </div>
          )}
        </div>
      </nav>
    </>
  );
}

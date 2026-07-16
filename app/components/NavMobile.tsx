'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';

const MAIN_LINKS = [
  { href: '/', label: 'Início' },
  { href: '/informacoes', label: 'Informações' },
  { href: '/rankings', label: 'Rankings' },
  { href: '/downloads', label: 'Downloads' },
  { href: '/campanhas', label: 'Campanhas' },
  { href: '/guias', label: 'Guias' },
  { href: '/noticias', label: 'Notícias' },
  { href: '/cadastro', label: 'Cadastro' },
];

const COMUNIDADE_LINKS = [
  { href: '/videos', label: 'Vídeos' },
  { href: '/streamers', label: 'Streamers' },
  { href: '/hall-da-fama', label: 'Hall da Fama' },
  { href: '/patentes', label: 'Patentes' },
  { href: '/eventos', label: 'Eventos' },
  { href: '/enquetes', label: 'Enquetes' },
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

export default function NavMobile() {
  const [open, setOpen] = useState(false);
  // o overlay so pode ir pro portal depois que o componente montar no
  // client (document ainda nao existe durante o SSR)
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // trava o scroll do body enquanto o menu esta aberto, pra nao rolar o
  // conteudo por baixo do overlay em telas pequenas
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  function close() {
    setOpen(false);
  }

  const menu = (
    <div
      className="mobile-menu open"
      role="dialog"
      aria-label="Menu de navegação"
      onClick={(e) => {
        // fecha ao clicar no fundo do overlay (fora dos links/painel)
        if (e.target === e.currentTarget) close();
      }}
    >
      <button className="mobile-menu-close" onClick={close} aria-label="Fechar menu">
        ×
      </button>

      <div style={{ marginBottom: 8 }}>
        {MAIN_LINKS.map((l) => (
          <Link key={l.href} href={l.href} onClick={close}>
            {l.label}
          </Link>
        ))}
      </div>

      <div className="mobile-section-title rune">Comunidade</div>
      {COMUNIDADE_LINKS.map((l) => (
        <Link key={l.href} href={l.href} onClick={close}>
          {l.label}
        </Link>
      ))}

      <div className="mobile-section-title rune">Lojas</div>
      {LOJAS_LINKS.map((l) => (
        <Link key={l.href} href={l.href} onClick={close}>
          {l.label}
        </Link>
      ))}

      <div style={{ marginTop: 24 }}>
        <Link
          href="/login"
          className="btn-fire rune"
          onClick={close}
          style={{ display: 'block', textAlign: 'center', padding: '12px 0' }}
        >
          Entrar na Conta
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <button
        className={`ham-btn ${open ? 'open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Fechar menu' : 'Abrir menu'}
        aria-expanded={open}
      >
        <span />
        <span />
        <span />
      </button>

      {/* renderizado via portal direto em document.body: o <nav> tem
          backdrop-filter, que cria um containing block pra descendentes
          position:fixed — sem o portal, o overlay ficava preso ao tamanho
          da barra de navegação (~60px) em vez de cobrir a tela inteira,
          e so mostrava um pedacinho do menu. */}
      {open && mounted && createPortal(menu, document.body)}
    </>
  );
}

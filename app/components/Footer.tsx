import Link from 'next/link';
import MuKaBumLogo from './MuKaBumLogo';
import { loadTheme, DEFAULT_THEME } from '@/lib/theme';

const FOOTER_EMBERS = [
  { left: 4,  dur: 7.5, delay: 0.0, size: 4 },
  { left: 13, dur: 9.2, delay: 1.4, size: 3 },
  { left: 24, dur: 8.0, delay: 2.8, size: 5 },
  { left: 35, dur: 10.4, delay: 0.6, size: 3 },
  { left: 46, dur: 7.8, delay: 3.5, size: 4 },
  { left: 57, dur: 9.6, delay: 1.9, size: 3 },
  { left: 68, dur: 8.4, delay: 0.3, size: 5 },
  { left: 79, dur: 10.0, delay: 2.2, size: 4 },
  { left: 90, dur: 8.8, delay: 3.9, size: 3 },
  { left: 97, dur: 9.4, delay: 1.1, size: 4 },
];

export default async function Footer() {
  const theme = await loadTheme();
  const social = theme.social;

  return (
    <footer>
      <div className="footer-embers" aria-hidden="true">
        {FOOTER_EMBERS.map((e, i) => (
          <div
            key={i}
            className="footer-ember-dot"
            style={{
              left: `${e.left}%`,
              width: e.size,
              height: e.size,
              animationDuration: `${e.dur}s`,
              animationDelay: `${e.delay}s`,
              ['--fe-drift' as string]: `${(i % 2 === 0 ? 1 : -1) * (10 + e.size * 3)}px`,
            }}
          />
        ))}
      </div>
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <MuKaBumLogo size={100} src={theme.logoUrl || undefined} alt={theme.siteName} className="footer-logo" />
            <p className="footer-desc">{theme.siteDescription || DEFAULT_THEME.siteDescription}</p>
          </div>
          <div>
            <div className="footer-head rune">Navegação</div>
            <ul className="footer-links">
              <li><Link href="/">Início</Link></li>
              <li><Link href="/rankings">Rankings</Link></li>
              <li><Link href="/downloads">Downloads</Link></li>
              <li><Link href="/noticias">Notícias</Link></li>
              <li><Link href="/marketplace">Marketplace</Link></li>
              <li><Link href="/cadastro">Cadastro</Link></li>
            </ul>
          </div>
          <div>
            <div className="footer-head rune">Redes Sociais</div>
            <div className="social-row">
              <a href={social.discord || '#'} target={social.discord ? '_blank' : undefined} rel="noreferrer" className="social-btn" title="Discord">
                <svg viewBox="0 0 24 24" fill="#8ea1e1" style={{ width: 16, height: 16 }}>
                  <path d="M20.317 4.3698a19.79 19.79 0 00-4.885-1.515.07.07 0 00-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 00-5.487 0 12.6 12.6 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 002.68 4.37a.07.07 0 00-.032.027C.533 9.046-.319 13.58.099 18.058a.082.082 0 00.031.056 19.9 19.9 0 006.031 3.034.077.077 0 00.084-.028c.464-.63.876-1.295 1.226-1.994a.076.076 0 00-.041-.106 13.107 13.107 0 01-1.872-.892.077.077 0 01-.008-.128c.126-.094.252-.192.372-.292a.074.074 0 01.078-.01c3.927 1.793 8.18 1.793 12.061 0a.075.075 0 01.078.009c.12.1.246.198.373.293a.077.077 0 01-.006.128 12.3 12.3 0 01-1.873.892.076.076 0 00-.04.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.84 19.84 0 006.002-3.03.077.077 0 00.031-.055c.5-5.177-.838-9.674-3.548-13.66a.061.061 0 00-.031-.03z" />
                </svg>
              </a>
              <a href={social.whatsapp || '#'} target={social.whatsapp ? '_blank' : undefined} rel="noreferrer" className="social-btn" title="WhatsApp">
                <svg viewBox="0 0 24 24" fill="#5fd68b" style={{ width: 16, height: 16 }}>
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347M12 22c-5.523 0-10-4.477-10-10S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10Z" />
                </svg>
              </a>
              <a href={social.instagram || '#'} target={social.instagram ? '_blank' : undefined} rel="noreferrer" className="social-btn" title="Instagram">
                <svg viewBox="0 0 24 24" fill="#e39ac2" style={{ width: 16, height: 16 }}>
                  <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0z" />
                </svg>
              </a>
              {social.youtube && (
                <a href={social.youtube} target="_blank" rel="noreferrer" className="social-btn" title="YouTube">
                  <svg viewBox="0 0 24 24" fill="#ff8a8a" style={{ width: 16, height: 16 }}>
                    <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>
              )}
            </div>
          </div>
          <div>
            <div className="footer-head rune">Equipe Online (0/4)</div>
            <ul className="footer-links">
              <li>GM-Bruce</li>
              <li>GM-Suporte</li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">© {new Date().getFullYear()} {theme.siteName}. Todos os direitos reservados.</div>
      </div>
    </footer>
  );
}

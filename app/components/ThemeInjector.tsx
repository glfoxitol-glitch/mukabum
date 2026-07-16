'use client';

import { useEffect } from 'react';
import type { ThemeConfig } from '@/lib/theme';

// Injeta as cores do tema ativo como CSS variables globais (:root).
// Renderizado como <style> (aplica antes mesmo da hidratação, já que o
// valor vem do server component) + um useEffect redundante que aplica as
// mesmas variáveis via JS, útil para futuras trocas de tema em tempo real
// (ex: preview ao vivo na tela de personalizar).
export default function ThemeInjector({ colors }: { colors: ThemeConfig['colors'] }) {
  const css = `:root{
    --void:${colors.void}; --iron:${colors.iron}; --iron-2:${colors.ironAlt}; --iron-3:${colors.ironAlt};
    --ember:${colors.ember}; --crimson:${colors.crimson}; --gold:${colors.gold}; --arcane:${colors.arcane};
    --bone:${colors.bone}; --bone-dim:${colors.boneDim};
  }`;

  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--void', colors.void);
    root.setProperty('--iron', colors.iron);
    root.setProperty('--iron-2', colors.ironAlt);
    root.setProperty('--iron-3', colors.ironAlt);
    root.setProperty('--ember', colors.ember);
    root.setProperty('--crimson', colors.crimson);
    root.setProperty('--gold', colors.gold);
    root.setProperty('--arcane', colors.arcane);
    root.setProperty('--bone', colors.bone);
    root.setProperty('--bone-dim', colors.boneDim);
  }, [colors]);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div style={{ display: 'none' }} data-theme-injector="active" />
    </>
  );
}

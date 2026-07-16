// Presets de tema visual. Cada preset preenche o conjunto completo de cores
// usadas pelas CSS variables globais (--void, --iron, --ember, --crimson,
// --gold, --arcane, --bone). Selecionados em /admin/personalizar.

export interface ThemeColors {
  void: string;
  iron: string;
  ironAlt: string;
  ember: string;
  crimson: string;
  gold: string;
  arcane: string;
  bone: string;
  boneDim: string;
}

export interface ThemePreset {
  id: string;
  nome: string;
  descricao: string;
  colors: ThemeColors;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'classic-mu',
    nome: 'Classic MU',
    descricao: 'Laranja ferrugem e dourado sobre verde escuro — combinando com o wyvern do background.',
    colors: {
      void: '#08080f',
      iron: '#101018',
      ironAlt: '#18182a',
      ember: '#e85d24',
      crimson: '#cc2030',
      gold: '#c8a23a',
      arcane: '#4a8acc',
      bone: '#d8d4cc',
      boneDim: '#989488',
    },
  },
  {
    id: 'dark-fantasy',
    nome: 'Dark Fantasy',
    descricao: 'Roxo escuro e azul noturno com prata — clima de céu estrelado e magia arcana.',
    colors: {
      void: '#050510',
      iron: '#12101f',
      ironAlt: '#1b1830',
      ember: '#7c3aed',
      crimson: '#a855f7',
      gold: '#c7c9e8',
      arcane: '#3b82f6',
      bone: '#e8e6f7',
      boneDim: '#9691b8',
    },
  },
  {
    id: 'golden-age',
    nome: 'Golden Age',
    descricao: 'Dourado e marrom com verde escuro — pergaminho antigo e glow dourado intenso.',
    colors: {
      void: '#0e0a04',
      iron: '#1c1509',
      ironAlt: '#2a1f0e',
      ember: '#d4af37',
      crimson: '#8a5a2b',
      gold: '#f0c85a',
      arcane: '#2e5339',
      bone: '#f2e4c4',
      boneDim: '#bfae86',
    },
  },
];

export function getPreset(id: string | undefined | null): ThemePreset {
  return THEME_PRESETS.find((p) => p.id === id) || THEME_PRESETS[0];
}

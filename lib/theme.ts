import { cache } from 'react';
import { getPool } from './db';
import { THEME_PRESETS, getPreset } from '@/app/themes/presets';

export interface ThemeConfig {
  siteName: string;
  siteTitle: string;
  siteDescription: string;
  logoUrl: string;
  temaAtivo: string;
  colors: {
    void: string;
    iron: string;
    ironAlt: string;
    ember: string;
    crimson: string;
    gold: string;
    arcane: string;
    bone: string;
    boneDim: string;
  };
  social: {
    discord: string;
    whatsapp: string;
    instagram: string;
    youtube: string;
  };
  hero: {
    titulo: string;
    subtitulo: string;
    botaoTexto: string;
    botaoLink: string;
    imagem: string;
  };
}

const DEFAULT_PRESET = THEME_PRESETS[0];

export const DEFAULT_THEME: ThemeConfig = {
  siteName: 'MuKaBum',
  siteTitle: 'MuKaBum — Season 6 Takumi',
  siteDescription: 'Servidor de MU Online Season 6 Takumi. PvP intenso, economia balanceada e eventos todos os dias.',
  logoUrl: '',
  temaAtivo: DEFAULT_PRESET.id,
  colors: { ...DEFAULT_PRESET.colors },
  social: {
    discord: '',
    whatsapp: '',
    instagram: '',
    youtube: '',
  },
  hero: {
    titulo: '',
    subtitulo: 'PvP intenso, economia balanceada e eventos todos os dias.',
    botaoTexto: 'Jogar Agora',
    botaoLink: '/cadastro',
    imagem: '',
  },
};

function pick(map: Record<string, string>, key: string, fallback: string): string {
  const value = map[key];
  return value && value.trim() !== '' ? value : fallback;
}

// Carrega o tema a partir da tabela site_config (config_key/config_value).
// Se a tabela não existir ou a conexão falhar, cai no tema padrão do MuKaBum
// para nunca quebrar o site.
async function fetchTheme(): Promise<ThemeConfig> {
  let rows: Record<string, string> = {};
  try {
    const pool = await getPool();
    const result = await pool.request().query('SELECT config_key, config_value FROM site_config');
    for (const row of result.recordset as { config_key: string; config_value: string }[]) {
      rows[row.config_key] = row.config_value;
    }
  } catch {
    return DEFAULT_THEME;
  }

  const preset = getPreset(rows['tema_ativo']);

  return {
    siteName: pick(rows, 'site_nome', DEFAULT_THEME.siteName),
    siteTitle: pick(rows, 'site_titulo', DEFAULT_THEME.siteTitle),
    siteDescription: pick(rows, 'site_descricao', DEFAULT_THEME.siteDescription),
    logoUrl: pick(rows, 'logo_url', DEFAULT_THEME.logoUrl),
    temaAtivo: preset.id,
    colors: {
      void: pick(rows, 'cor_fundo', preset.colors.void),
      iron: pick(rows, 'cor_iron', preset.colors.iron),
      ironAlt: preset.colors.ironAlt,
      ember: pick(rows, 'cor_destaque', preset.colors.ember),
      crimson: pick(rows, 'cor_crimson', preset.colors.crimson),
      gold: pick(rows, 'cor_logo', preset.colors.gold),
      arcane: pick(rows, 'cor_arcane', preset.colors.arcane),
      bone: pick(rows, 'cor_texto', preset.colors.bone),
      boneDim: preset.colors.boneDim,
    },
    social: {
      discord: pick(rows, 'social_discord', ''),
      whatsapp: pick(rows, 'social_whatsapp', ''),
      instagram: pick(rows, 'social_instagram', ''),
      youtube: pick(rows, 'social_youtube', ''),
    },
    hero: {
      titulo: pick(rows, 'hero_titulo', DEFAULT_THEME.hero.titulo),
      subtitulo: pick(rows, 'hero_subtitulo', DEFAULT_THEME.hero.subtitulo),
      botaoTexto: pick(rows, 'hero_botao_texto', DEFAULT_THEME.hero.botaoTexto),
      botaoLink: pick(rows, 'hero_botao_link', DEFAULT_THEME.hero.botaoLink),
      imagem: pick(rows, 'hero_imagem', DEFAULT_THEME.hero.imagem),
    },
  };
}

// cache() garante uma única leitura do banco por requisição, mesmo que
// Nav, Footer e a página inicial chamem loadTheme() de forma independente.
export const loadTheme = cache(fetchTheme);

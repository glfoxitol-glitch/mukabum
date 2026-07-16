import { query } from './db';

// ============================================================================
// Toda função aqui tenta consultar o SQL Server de verdade primeiro.
// Se a conexão falhar (ex: .env.local ainda não configurado pelo Hermes),
// cai automaticamente em dados de exemplo — o site NUNCA quebra por causa
// disso, só mostra dados fake até o banco estar plugado.
// ============================================================================

export type RankRow = { pos: number; name: string; klass: string; value: number; online?: boolean };
export type MarketItem = {
  id: number;
  name: string;
  price: number;
  coin: string;
  level: number | null;
  itemOption: string | null;
};
export type ShopItem = { id: number; name: string; price: number; coin: string; image: string | null };
export type NewsPost = { id: number; title: string; slug: string; body: string; createDate: string };
export type Guide = { id: number; title: string; slug: string; createDate: string; categoryId: number; up: number; down: number };
export type Campaign = {
  id: number;
  title: string;
  description: string;
  goalValue: number;
  startDate: string;
  endDate: string;
  rewards: { name: string; quantity: number }[];
};

// ---------------------------------------------------------------------------
// RANKINGS — tabelas do jogo (sem prefixo mw_), conforme mapeado pelo Hermes
// ---------------------------------------------------------------------------

const FALLBACK_RESETS: RankRow[] = [
  { pos: 1, name: 'Ignis', klass: 'Blade Master', value: 1284, online: true },
  { pos: 2, name: 'Cinza', klass: 'High Elf', value: 1109 },
  { pos: 3, name: 'Ashborn', klass: 'Dimension Master', value: 987, online: true },
  { pos: 4, name: 'Voraz', klass: 'Duel Master', value: 921 },
  { pos: 5, name: 'MirageQ', klass: 'Soul Master', value: 874, online: true },
];

export async function getTopResets(limit = 10): Promise<RankRow[]> {
  try {
    // Tabela padrão de personagens do MU Online. Ajuste o nome da coluna de
    // classe (`Class`) se o seu servidor usar um mapeamento diferente.
    const rows = await query<any>(
      `SELECT TOP (@limit) Name, Class, ResetCount
       FROM Character
       ORDER BY ResetCount DESC`,
      { limit }
    );
    return rows.map((r, i) => ({
      pos: i + 1,
      name: r.Name,
      klass: classIdToName(r.Class),
      value: r.ResetCount ?? 0,
      // online: removido
    }));
  } catch (err) {
    console.warn('[data] getTopResets: usando fallback —', (err as Error).message);
    return FALLBACK_RESETS.slice(0, limit);
  }
}

const FALLBACK_PVP: RankRow[] = [
  { pos: 1, name: 'Widow', klass: 'Rage Fighter', value: 4021 },
  { pos: 2, name: 'Bloodfang', klass: 'Blade Master', value: 3865 },
  { pos: 3, name: 'MirageQ', klass: 'Soul Master', value: 3310 },
];

export async function getTopPvP(limit = 10): Promise<RankRow[]> {
  try {
    // RankingKingPlayer.Name é varchar(10) — atenção ao limite ao exibir.
    const rows = await query<any>(
      `SELECT TOP (@limit) Name, Score FROM RankingKingPlayer ORDER BY Score DESC`,
      { limit }
    );
    return rows.map((r, i) => ({ pos: i + 1, name: r.Name, klass: '', value: r.Score }));
  } catch (err) {
    console.warn('[data] getTopPvP: usando fallback —', (err as Error).message);
    return FALLBACK_PVP.slice(0, limit);
  }
}

const FALLBACK_GUILDS: RankRow[] = [
  { pos: 1, name: 'Kabum Legion', klass: 'Castle Owner', value: 32 },
  { pos: 2, name: 'NoxOrder', klass: 'Membros', value: 28 },
  { pos: 3, name: 'Ashbound', klass: 'Membros', value: 24 },
];

export async function getTopGuilds(limit = 10): Promise<RankRow[]> {
  try {
    const rows = await query<any>(
      `SELECT TOP (@limit) Name, Score FROM RankingKingGuild ORDER BY Score DESC`,
      { limit }
    );
    return rows.map((r, i) => ({ pos: i + 1, name: r.Name, klass: 'Membros', value: r.Score }));
  } catch (err) {
    console.warn('[data] getTopGuilds: usando fallback —', (err as Error).message);
    return FALLBACK_GUILDS.slice(0, limit);
  }
}

// Tradução simplificada do código de classe do MU (ajuste conforme sua tabela real).
function classIdToName(code: number): string {
  const map: Record<number, string> = {
    0: 'Dark Wizard', 2: 'Dark Knight', 4: 'Fairy Elf', 8: 'Magic Gladiator',
    16: 'Dark Lord', 20: 'Rage Fighter', 24: 'Grow Lancer', 25: 'Rune Wizard',
    32: 'Slayer', 48: 'Gun Crusher', 64: 'Mage', 72: 'Illusion Knight',
  };
  return map[code] ?? 'Aventureiro';
}

// ---------------------------------------------------------------------------
// ESTATÍSTICAS DO SERVIDOR
// ---------------------------------------------------------------------------

export async function getServerStats() {
  try {
    const [accounts] = await query<any>(`SELECT COUNT(*) AS total FROM MEMB_INFO`);
    return {
      totalAccounts: accounts?.total ?? 3412,
      online: true, // pode trocar por uma checagem real de socket/porta do GS depois
    };
  } catch (err) {
    console.warn('[data] getServerStats: usando fallback —', (err as Error).message);
    return { totalAccounts: 3412, online: true };
  }
}

// ---------------------------------------------------------------------------
// MARKETPLACE — mw_market_items (schema mapeado pelo Hermes)
// ---------------------------------------------------------------------------

const FALLBACK_MARKET: MarketItem[] = [
  { id: 1, name: 'Calça Tóxica', price: 12, coin: 'WCoinC', level: 380, itemOption: 'Excelente' },
  { id: 2, name: 'Escudo Blazing', price: 15, coin: 'WCoinC', level: 380, itemOption: 'Excelente' },
  { id: 3, name: 'Wing of Illusion', price: 20, coin: 'WCoinC', level: 400, itemOption: 'Excelente' },
];

export async function getMarketplaceItems(limit = 24): Promise<MarketItem[]> {
  try {
    const rows = await query<any>(
      `SELECT TOP (@limit) id, item_name, price, coin, item_level, item_option
       FROM mw_market_items
       WHERE bought_by IS NULL
       ORDER BY selling_start_date DESC`,
      { limit }
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.item_name,
      price: r.price,
      coin: coinLabel(r.coin),
      level: r.item_level,
      itemOption: r.item_option,
    }));
  } catch (err) {
    console.warn('[data] getMarketplaceItems: usando fallback —', (err as Error).message);
    return FALLBACK_MARKET.slice(0, limit);
  }
}

// ---------------------------------------------------------------------------
// LOJA DE ITENS — mw_shops + mw_shop_items
// ---------------------------------------------------------------------------

const FALLBACK_SHOP: ShopItem[] = [
  { id: 1, name: 'Box Talismã', price: 5, coin: 'WCoinC', image: null },
  { id: 2, name: 'Jewel of UP', price: 100, coin: 'WCoinC', image: null },
  { id: 3, name: 'Goblin Point Pack', price: 50, coin: 'WCoinC', image: null },
];

export async function getShopItems(limit = 24): Promise<ShopItem[]> {
  try {
    const rows = await query<any>(
      `SELECT TOP (@limit) si.id, si.name, si.price, s.coin, si.image
       FROM mw_shop_items si
       INNER JOIN mw_shops s ON s.id = si.shop_id
       WHERE si.active = 1
       ORDER BY si.id ASC`,
      { limit }
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      price: r.price,
      coin: coinLabel(r.coin),
      image: r.image,
    }));
  } catch (err) {
    console.warn('[data] getShopItems: usando fallback —', (err as Error).message);
    return FALLBACK_SHOP.slice(0, limit);
  }
}

// CONFIRMADO com o Hermes em 01/07/2026: mw_shops.coin e mw_market_items.coin
// guardam o texto direto ("Creditos"), não um código numérico. Passa direto,
// com um mapa pequeno só de segurança caso apareçam outros valores um dia.
function coinLabel(coin: number | string): string {
  const map: Record<string, string> = { '0': 'WCoinC', '1': 'WCoinP', '2': 'Goblin Point' };
  const raw = String(coin);
  return map[raw] ?? raw; // "Creditos" (ou qualquer outro texto) passa direto
}

// ---------------------------------------------------------------------------
// NOTÍCIAS — mw_posts
// ---------------------------------------------------------------------------

const FALLBACK_NEWS: NewsPost[] = [
  {
    id: 1,
    title: 'Novos Planos VIP no MuKaBum',
    slug: 'novos-planos-vip',
    body: 'Atendendo a pedidos, agora você tem muito mais flexibilidade pra garantir suas vantagens in-game.',
    createDate: '2026-07-01',
  },
];

export async function getNews(limit = 10): Promise<NewsPost[]> {
  try {
    const rows = await query<any>(
      `SELECT TOP (@limit) id, title, slug, body, create_date
       FROM mw_posts
       ORDER BY create_date DESC`,
      { limit }
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      slug: r.slug,
      body: r.body,
      createDate: r.create_date,
    }));
  } catch (err) {
    console.warn('[data] getNews: usando fallback —', (err as Error).message);
    return FALLBACK_NEWS.slice(0, limit);
  }
}

// ---------------------------------------------------------------------------
// GUIAS — mw_guides
// ---------------------------------------------------------------------------

const FALLBACK_GUIDES: Guide[] = [
  { id: 1, title: 'GUIA: DROPS DAS BOX CUSTOM', slug: 'drops-box-custom', createDate: '2026-07-01', categoryId: 1, up: 12, down: 1 },
];

export async function getGuides(limit = 20, categoryId?: number): Promise<Guide[]> {
  try {
    const rows = await query<any>(
      categoryId
        ? `SELECT TOP (@limit) id, title, slug, category_id, up, down
           FROM mw_guides WHERE active = 1 AND category_id = @categoryId ORDER BY sequence ASC`
        : `SELECT TOP (@limit) id, title, slug, category_id, up, down
           FROM mw_guides WHERE active = 1 ORDER BY sequence ASC`,
      categoryId ? { limit, categoryId } : { limit }
    );
    return rows.map((r) => ({
      id: r.id, title: r.title, slug: r.slug, createDate: '',
      categoryId: r.category_id, up: r.up ?? 0, down: r.down ?? 0,
    }));
  } catch (err) {
    console.warn('[data] getGuides: usando fallback —', (err as Error).message);
    return FALLBACK_GUIDES.slice(0, limit);
  }
}

// ---------------------------------------------------------------------------
// CAMPANHAS — mw_campaigns + mw_campaign_rewards (tabelas NOVAS, ver DEPLOY.md
// para o SQL de criação — não existiam no schema mapeado pelo Hermes)
// ---------------------------------------------------------------------------

const FALLBACK_CAMPAIGNS: Campaign[] = [
  { id: 1, title: 'Campanha de Julho 01', description: 'A cada R$10,00 doados, colete as recompensas:', goalValue: 10, startDate: '2026-07-01', endDate: '2026-07-31', rewards: [{ name: 'Box of Kundun +1', quantity: 1 }] },
  { id: 2, title: 'Campanha de Julho 02', description: 'A cada R$20,00 doados, colete as recompensas:', goalValue: 20, startDate: '2026-07-01', endDate: '2026-07-31', rewards: [{ name: 'Box of Kundun +2', quantity: 1 }, { name: 'Box of Kundun +1', quantity: 2 }] },
  { id: 3, title: 'Campanha de Julho 03', description: 'A cada R$50,00 doados, colete as recompensas:', goalValue: 50, startDate: '2026-07-01', endDate: '2026-07-31', rewards: [{ name: 'Box of Kundun +2', quantity: 2 }, { name: 'Box of Kundun +3', quantity: 1 }] },
  { id: 4, title: 'Campanha de Julho 04', description: 'A cada R$100,00 doados, resgate as recompensas:', goalValue: 100, startDate: '2026-07-01', endDate: '2026-07-31', rewards: [{ name: 'Box of Kundun +3', quantity: 2 }, { name: 'Box of Kundun +4', quantity: 1 }, { name: 'Box of Kundun +5', quantity: 1 }] },
];

export async function getCampaigns(): Promise<Campaign[]> {
  try {
    const campaigns = await query<any>(
      `SELECT id, title, description, goal_value, start_date, end_date
       FROM mw_campaigns
       WHERE active = 1 AND end_date >= GETDATE()
       ORDER BY goal_value ASC`
    );
    const rewards = await query<any>(
      `SELECT campaign_id, item_name, quantity
       FROM mw_campaign_rewards
       ORDER BY sequence ASC`
    );
    return campaigns.map((c) => ({
      id: c.id,
      title: c.title,
      description: c.description,
      goalValue: c.goal_value,
      startDate: c.start_date,
      endDate: c.end_date,
      rewards: rewards
        .filter((r) => r.campaign_id === c.id)
        .map((r) => ({ name: r.item_name, quantity: r.quantity })),
    }));
  } catch (err) {
    console.warn('[data] getCampaigns: usando fallback —', (err as Error).message);
    return FALLBACK_CAMPAIGNS;
  }
}

// ---------------------------------------------------------------------------
// COMENTÁRIOS DAS NOTÍCIAS — mw_posts_comments
// ---------------------------------------------------------------------------

export type Comment = { id: number; comment: string; author: string; createDate: string };

export async function getComments(postId: number): Promise<Comment[]> {
  try {
    const rows = await query<any>(
      `SELECT id, comment, author, create_date
       FROM mw_posts_comments
       WHERE post_id = @postId
       ORDER BY create_date DESC`,
      { postId }
    );
    return rows.map((r) => ({ id: r.id, comment: r.comment, author: r.author, createDate: r.create_date }));
  } catch (err) {
    console.warn('[data] getComments: sem comentários (banco indisponível) —', (err as Error).message);
    return [];
  }
}

// ---------------------------------------------------------------------------
// GUIAS — categorias + votos (mw_guide_categories, mw_guide_votes)
// ---------------------------------------------------------------------------

export type GuideCategory = { id: number; name: string; slug: string };

export async function getGuideCategories(): Promise<GuideCategory[]> {
  try {
    const rows = await query<any>(
      `SELECT id, name, slug FROM mw_guide_categories WHERE active = 1 ORDER BY sequence ASC`
    );
    return rows.map((r) => ({ id: r.id, name: r.name, slug: r.slug }));
  } catch (err) {
    console.warn('[data] getGuideCategories: usando fallback —', (err as Error).message);
    return [{ id: 1, name: 'Geral', slug: 'geral' }];
  }
}

// ---------------------------------------------------------------------------
// VÍDEOS — mw_videos
// ---------------------------------------------------------------------------

export type VideoItem = { id: number; title: string; description: string; url: string };

const FALLBACK_VIDEOS: VideoItem[] = [
  { id: 1, title: 'Trailer MuKaBum Season 6', description: 'Conheça o servidor', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
];

export async function getVideos(limit = 20): Promise<VideoItem[]> {
  try {
    const rows = await query<any>(
      `SELECT TOP (@limit) id, title, description, url
       FROM mw_videos
       WHERE active = 1
       ORDER BY sequence ASC`,
      { limit }
    );
    return rows.map((r) => ({ id: r.id, title: r.title, description: r.description, url: r.url }));
  } catch (err) {
    console.warn('[data] getVideos: usando fallback —', (err as Error).message);
    return FALLBACK_VIDEOS.slice(0, limit);
  }
}

// ---------------------------------------------------------------------------
// STREAMERS — mw_streamers
// ---------------------------------------------------------------------------

export type Streamer = { id: number; account: string; twitch: string; status: 'online' | 'offline'; link: string };

const FALLBACK_STREAMERS: Streamer[] = [
  { id: 1, account: 'Bruce', twitch: 'bruce_mukabum', status: 'offline', link: 'https://twitch.tv/bruce_mukabum' },
];

export async function getStreamers(): Promise<Streamer[]> {
  try {
    const rows = await query<any>(
      `SELECT id, account, twitch, status, link FROM mw_streamers ORDER BY status DESC, account ASC`
    );
    return rows.map((r) => ({ id: r.id, account: r.account, twitch: r.twitch, status: r.status, link: r.link }));
  } catch (err) {
    console.warn('[data] getStreamers: usando fallback —', (err as Error).message);
    return FALLBACK_STREAMERS;
  }
}

// ---------------------------------------------------------------------------
// SLIDES — mw_slides (banner rotativo)
// ---------------------------------------------------------------------------

export type Slide = { id: number; image: string; title: string; url: string };

const FALLBACK_SLIDES: Slide[] = [
  { id: 1, image: '', title: 'Temporada de Verão', url: '/noticias' },
  { id: 2, image: '', title: 'Novo VIP Kabum', url: '/informacoes' },
  { id: 3, image: '', title: 'Golden Invasion todo Sábado', url: '/informacoes' },
];

export async function getSlides(): Promise<Slide[]> {
  try {
    const rows = await query<any>(
      `SELECT id, image, title, url FROM mw_slides WHERE active = 1 ORDER BY sequence ASC`
    );
    if (rows.length === 0) return FALLBACK_SLIDES;
    return rows.map((r) => ({ id: r.id, image: r.image, title: r.title, url: r.url }));
  } catch (err) {
    console.warn('[data] getSlides: usando fallback —', (err as Error).message);
    return FALLBACK_SLIDES;
  }
}

// ---------------------------------------------------------------------------
// HALL DA FAMA — mw_records
// ---------------------------------------------------------------------------

export type HallRecord = { id: number; type: string; record: string; recordDate: string };

const FALLBACK_RECORDS: HallRecord[] = [
  { id: 1, type: 'Primeiro 400 Reset', record: 'Ignis', recordDate: '2026-06-15' },
  { id: 2, type: 'Maior dano em Golden Invasion', record: '1.284.000', recordDate: '2026-06-20' },
];

export async function getRecords(): Promise<HallRecord[]> {
  try {
    const rows = await query<any>(`SELECT id, type, record, record_date FROM mw_records ORDER BY record_date DESC`);
    return rows.map((r) => ({ id: r.id, type: r.type, record: r.record, recordDate: r.record_date }));
  } catch (err) {
    console.warn('[data] getRecords: usando fallback —', (err as Error).message);
    return FALLBACK_RECORDS;
  }
}

// ---------------------------------------------------------------------------
// PATENTES — mw_patents (títulos concedidos por resets/level)
// ---------------------------------------------------------------------------

export type Patent = {
  id: number; title: string; command: string; image: string | null;
  resets: number; levels: number; masterLevels: number; masterResets: number;
};

const FALLBACK_PATENTS: Patent[] = [
  { id: 1, title: 'Veterano', command: '/patente veterano', image: null, resets: 100, levels: 400, masterLevels: 0, masterResets: 0 },
  { id: 2, title: 'Lenda de Kabum', command: '/patente lenda', image: null, resets: 1000, levels: 400, masterLevels: 200, masterResets: 10 },
];

export async function getPatents(): Promise<Patent[]> {
  try {
    const rows = await query<any>(
      `SELECT id, title, command, image, resets, levels, master_levels, master_resets
       FROM mw_patents WHERE active = 1 ORDER BY sequence ASC`
    );
    return rows.map((r) => ({
      id: r.id, title: r.title, command: r.command, image: r.image,
      resets: r.resets, levels: r.levels, masterLevels: r.master_levels, masterResets: r.master_resets,
    }));
  } catch (err) {
    console.warn('[data] getPatents: usando fallback —', (err as Error).message);
    return FALLBACK_PATENTS;
  }
}

// ---------------------------------------------------------------------------
// PACOTES — mw_packages (VIP / moedas) — ⚠️ MODO DEMONSTRAÇÃO (sem gateway ainda)
// ---------------------------------------------------------------------------

export type PackageItem = {
  id: number; name: string; description: string; price: number;
  vipDays: number | null; active: boolean;
};

const FALLBACK_PACKAGES: PackageItem[] = [
  { id: 1, name: 'VIP Kabum 7 dias', description: 'Taxas de sucesso maiores e reset no local', price: 20, vipDays: 7, active: true },
  { id: 2, name: 'VIP Kabum 30 dias', description: 'Taxas de sucesso maiores e reset no local', price: 60, vipDays: 30, active: true },
  { id: 3, name: 'Pacote 500 Créditos', description: 'Créditos pra Loja de Itens', price: 25, vipDays: null, active: true },
];

export async function getPackages(): Promise<PackageItem[]> {
  try {
    const rows = await query<any>(
      `SELECT id, package, description, price, vipdays
       FROM mw_packages WHERE active = 1 ORDER BY sequence ASC`
    );
    return rows.map((r) => ({
      id: r.id, name: r.package, description: r.description, price: r.price,
      vipDays: r.vipdays, active: true,
    }));
  } catch (err) {
    console.warn('[data] getPackages: usando fallback —', (err as Error).message);
    return FALLBACK_PACKAGES;
  }
}

// ---------------------------------------------------------------------------
// CÂMBIO — mw_exchange_hour_packages — ⚠️ MODO DEMONSTRAÇÃO
// ---------------------------------------------------------------------------

export type ExchangePackage = { id: number; name: string; description: string; hours: number; vipDays: number | null };

const FALLBACK_EXCHANGE: ExchangePackage[] = [
  { id: 1, name: 'Câmbio Rápido', description: 'Troca horas de VIP por créditos', hours: 24, vipDays: 1 },
];

export async function getExchangePackages(): Promise<ExchangePackage[]> {
  try {
    const rows = await query<any>(
      `SELECT id, package, description, hours, vipdays
       FROM mw_exchange_hour_packages WHERE active = 1 ORDER BY sequence ASC`
    );
    return rows.map((r) => ({ id: r.id, name: r.package, description: r.description, hours: r.hours, vipDays: r.vipdays }));
  } catch (err) {
    console.warn('[data] getExchangePackages: usando fallback —', (err as Error).message);
    return FALLBACK_EXCHANGE;
  }
}

// ---------------------------------------------------------------------------
// EVENTOS — mw_events + mw_event_categories
// ---------------------------------------------------------------------------

export type EventItem = { id: number; name: string; featured: boolean; times: string[]; categoryName: string };

const FALLBACK_EVENTS: EventItem[] = [
  { id: 1, name: 'Blood Castle', featured: true, times: ['02:00', '14:00', '20:00'], categoryName: 'PvE' },
  { id: 2, name: 'Devil Square', featured: true, times: ['02:30', '14:30', '20:30'], categoryName: 'PvE' },
  { id: 3, name: 'Golden Invasion', featured: true, times: ['22:00'], categoryName: 'Invasão' },
];

export async function getEvents(): Promise<EventItem[]> {
  try {
    const rows = await query<any>(
      `SELECT e.id, e.name, e.featured, e.times, c.name AS category_name
       FROM mw_events e LEFT JOIN mw_event_categories c ON c.id = e.category_id
       ORDER BY e.id ASC`
    );
    return rows.map((r) => ({
      id: r.id, name: r.name, featured: !!r.featured,
      times: safeParseJsonArray(r.times), categoryName: r.category_name ?? 'Geral',
    }));
  } catch (err) {
    console.warn('[data] getEvents: usando fallback —', (err as Error).message);
    return FALLBACK_EVENTS;
  }
}

function safeParseJsonArray(value: any): string[] {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// ENQUETES — mw_polls + mw_polls_answers
// ---------------------------------------------------------------------------

export type Poll = { id: number; title: string; answers: { id: number; answer: string; total: number }[] };

const FALLBACK_POLL: Poll = {
  id: 1,
  title: 'Qual evento você mais gosta?',
  answers: [
    { id: 1, answer: 'Blood Castle', total: 42 },
    { id: 2, answer: 'Golden Invasion', total: 61 },
    { id: 3, answer: 'Castle Siege', total: 28 },
  ],
};

export async function getActivePoll(): Promise<Poll | null> {
  try {
    const polls = await query<any>(
      `SELECT TOP 1 id, title FROM mw_polls WHERE active = 1 AND end_date >= GETDATE() ORDER BY start_date DESC`
    );
    if (polls.length === 0) return null;
    const poll = polls[0];
    const answers = await query<any>(
      `SELECT id, answer, total FROM mw_polls_answers WHERE poll_id = @pollId ORDER BY sequence ASC`,
      { pollId: poll.id }
    );
    return { id: poll.id, title: poll.title, answers: answers.map((a) => ({ id: a.id, answer: a.answer, total: a.total })) };
  } catch (err) {
    console.warn('[data] getActivePoll: usando fallback —', (err as Error).message);
    return FALLBACK_POLL;
  }
}

// ---------------------------------------------------------------------------
// CATEGORIAS DA LOJA — mw_shop_categories
// ---------------------------------------------------------------------------

export type ShopCategory = { id: number; name: string; icon: string | null };

export async function getShopCategories(): Promise<ShopCategory[]> {
  try {
    const rows = await query<any>(
      `SELECT id, name, icon FROM mw_shop_categories WHERE active = 1 ORDER BY sequence ASC`
    );
    return rows.map((r) => ({ id: r.id, name: r.name, icon: r.icon }));
  } catch (err) {
    console.warn('[data] getShopCategories: usando fallback —', (err as Error).message);
    return [];
  }
}

// ---------------------------------------------------------------------------
// MERCADO DIRETO — mw_direct_market_items — ⚠️ MODO DEMONSTRAÇÃO
// ---------------------------------------------------------------------------

export type DirectMarketItem = { id: number; itemName: string; price: number; account: string; target: string };

const FALLBACK_DIRECT_MARKET: DirectMarketItem[] = [
  { id: 1, itemName: 'Wings of Despair +13', price: 150, account: 'Ignis', target: 'Cinza' },
];

export async function getDirectMarketItems(limit = 20): Promise<DirectMarketItem[]> {
  try {
    const rows = await query<any>(
      `SELECT TOP (@limit) id, hex, price, account, target
       FROM mw_direct_market_items WHERE status = 'pending' ORDER BY create_date DESC`,
      { limit }
    );
    return rows.map((r) => ({ id: r.id, itemName: r.hex, price: r.price, account: r.account, target: r.target }));
  } catch (err) {
    console.warn('[data] getDirectMarketItems: usando fallback —', (err as Error).message);
    return FALLBACK_DIRECT_MARKET.slice(0, limit);
  }
}

// ---------------------------------------------------------------------------
// MERCADO DE CONTAS — mw_account_market_accounts — ⚠️ MODO DEMONSTRAÇÃO (PIX real)
// ---------------------------------------------------------------------------

export type AccountListing = { id: number; price: number; account: string; contact: string };

const FALLBACK_ACCOUNT_MARKET: AccountListing[] = [
  { id: 1, price: 250, account: 'ContaVIP99', contact: 'Falar no Discord' },
];

export async function getAccountListings(): Promise<AccountListing[]> {
  try {
    const rows = await query<any>(
      `SELECT id, price, account, contact FROM mw_account_market_accounts WHERE status = 'available' ORDER BY create_date DESC`
    );
    return rows.map((r) => ({ id: r.id, price: r.price, account: r.account, contact: r.contact }));
  } catch (err) {
    console.warn('[data] getAccountListings: usando fallback —', (err as Error).message);
    return FALLBACK_ACCOUNT_MARKET;
  }
}

// ---------------------------------------------------------------------------
// LOOTBOX — mw_lootboxes + mw_lootboxes_items — ⚠️ MODO DEMONSTRAÇÃO
// ---------------------------------------------------------------------------

export type Lootbox = { id: number; name: string; description: string; coin: string; amount: number; image: string | null };

const FALLBACK_LOOTBOXES: Lootbox[] = [
  { id: 1, name: 'Caixa Kundun', description: 'Itens raros e jewels', coin: 'Creditos', amount: 15, image: null },
];

export async function getLootboxes(): Promise<Lootbox[]> {
  try {
    const rows = await query<any>(
      `SELECT id, name, description, coin, amount, image FROM mw_lootboxes WHERE active = 1 ORDER BY sequence ASC`
    );
    return rows.map((r) => ({ id: r.id, name: r.name, description: r.description, coin: r.coin, amount: r.amount, image: r.image }));
  } catch (err) {
    console.warn('[data] getLootboxes: usando fallback —', (err as Error).message);
    return FALLBACK_LOOTBOXES;
  }
}

// ---------------------------------------------------------------------------
// SORTEIOS — mw_raffles — ⚠️ MODO DEMONSTRAÇÃO
// ---------------------------------------------------------------------------

export type Raffle = { id: number; name: string; description: string; price: number; totalNumbers: number; numbersSold: number };

const FALLBACK_RAFFLES: Raffle[] = [
  { id: 1, name: 'Sorteio de Wings +13', description: 'Concorra a uma Wings of Despair +13', price: 5, totalNumbers: 100, numbersSold: 42 },
];

export async function getRaffles(): Promise<Raffle[]> {
  try {
    const raffles = await query<any>(
      `SELECT id, name, description, price, total_numbers FROM mw_raffles WHERE active = 1 ORDER BY create_date DESC`
    );
    const sold = await query<any>(`SELECT raffle_id, COUNT(*) AS total FROM mw_raffle_numbers GROUP BY raffle_id`);
    return raffles.map((r) => ({
      id: r.id, name: r.name, description: r.description, price: r.price, totalNumbers: r.total_numbers,
      numbersSold: sold.find((s) => s.raffle_id === r.id)?.total ?? 0,
    }));
  } catch (err) {
    console.warn('[data] getRaffles: usando fallback —', (err as Error).message);
    return FALLBACK_RAFFLES;
  }
}

// ---------------------------------------------------------------------------
// BUG TRACKER — mw_trackers (público, não precisa login)
// ---------------------------------------------------------------------------

export type BugReport = {
  id: number; title: string; description: string; status: string;
  system: string; up: number; down: number; account: string;
};

const FALLBACK_BUGS: BugReport[] = [
  { id: 1, title: 'Skill trava ao usar em PvP', description: 'Acontece com Blade Master no mapa Devias', status: 'aberto', system: 'GameServer', up: 5, down: 0, account: 'Ignis' },
];

export async function getBugReports(limit = 30): Promise<BugReport[]> {
  try {
    const rows = await query<any>(
      `SELECT TOP (@limit) id, title, description, status, system, up, down, account
       FROM mw_trackers WHERE is_public = 1 ORDER BY create_date DESC`,
      { limit }
    );
    return rows.map((r) => ({
      id: r.id, title: r.title, description: r.description, status: r.status,
      system: r.system, up: r.up ?? 0, down: r.down ?? 0, account: r.account,
    }));
  } catch (err) {
    console.warn('[data] getBugReports: usando fallback —', (err as Error).message);
    return FALLBACK_BUGS.slice(0, limit);
  }
}

// ---------------------------------------------------------------------------
// CATÁLOGO DE ITENS — mw_items (público)
// ---------------------------------------------------------------------------

export type ItemCatalogEntry = {
  id: number; name: string; reqLevel: number; reqStrength: number; reqAgility: number;
  defense: number | null; minDamage: number | null; maxDamage: number | null;
};

const FALLBACK_ITEMS: ItemCatalogEntry[] = [
  { id: 1, name: 'Blade of Destruction', reqLevel: 380, reqStrength: 316, reqAgility: 214, defense: null, minDamage: 158, maxDamage: 187 },
  { id: 2, name: 'Dragon Armor', reqLevel: 320, reqStrength: 208, reqAgility: 108, defense: 132, minDamage: null, maxDamage: null },
];

export async function getItemCatalog(search = '', limit = 40): Promise<ItemCatalogEntry[]> {
  try {
    const rows = await query<any>(
      search
        ? `SELECT TOP (@limit) id, name, req_level, req_strength, req_agility, defense, min_damage, max_damage
           FROM mw_items WHERE name LIKE @search ORDER BY name ASC`
        : `SELECT TOP (@limit) id, name, req_level, req_strength, req_agility, defense, min_damage, max_damage
           FROM mw_items ORDER BY name ASC`,
      search ? { limit, search: `%${search}%` } : { limit }
    );
    return rows.map((r) => ({
      id: r.id, name: r.name, reqLevel: r.req_level, reqStrength: r.req_strength, reqAgility: r.req_agility,
      defense: r.defense, minDamage: r.min_damage, maxDamage: r.max_damage,
    }));
  } catch (err) {
    console.warn('[data] getItemCatalog: usando fallback —', (err as Error).message);
    return FALLBACK_ITEMS.slice(0, limit);
  }
}

// ---------------------------------------------------------------------------
// CONQUISTAS — mw_achievements (lista pública) + mw_achievements_account (pessoal)
// ---------------------------------------------------------------------------

export type Achievement = { id: number; name: string; description: string };

const FALLBACK_ACHIEVEMENTS: Achievement[] = [
  { id: 1, name: 'Primeiro Reset', description: 'Faça seu primeiro reset' },
  { id: 2, name: 'Lenda Viva', description: 'Alcance 1000 resets' },
];

export async function getAchievements(): Promise<Achievement[]> {
  try {
    const rows = await query<any>(`SELECT id, name, description FROM mw_achievements WHERE active = 1 ORDER BY sequence ASC`);
    return rows.map((r) => ({ id: r.id, name: r.name, description: r.description }));
  } catch (err) {
    console.warn('[data] getAchievements: usando fallback —', (err as Error).message);
    return FALLBACK_ACHIEVEMENTS;
  }
}

export async function getMyAchievements(account: string): Promise<number[]> {
  try {
    const rows = await query<any>(`SELECT achievement_id FROM mw_achievements_account WHERE account = @account`, { account });
    return rows.map((r) => r.achievement_id);
  } catch (err) {
    console.warn('[data] getMyAchievements: sem dados (banco indisponível) —', (err as Error).message);
    return [];
  }
}

// ---------------------------------------------------------------------------
// LEILÃO — mw_auctions + mw_auction_items — ⚠️ MODO DEMONSTRAÇÃO
// ---------------------------------------------------------------------------

export type AuctionItem = { id: number; itemName: string; initialBid: number; bestBid: number | null; bestBidAccount: string | null; endDate: string };

const FALLBACK_AUCTIONS: AuctionItem[] = [
  { id: 1, itemName: 'Wings of Despair +13', initialBid: 100, bestBid: 180, bestBidAccount: 'Ignis', endDate: '2026-07-10' },
];

export async function getAuctionItems(): Promise<AuctionItem[]> {
  try {
    const rows = await query<any>(
      `SELECT ai.id, ai.hex, ai.initial_bid, ai.best_bid, ai.best_bid_account, a.end_date
       FROM mw_auction_items ai INNER JOIN mw_auctions a ON a.id = ai.auction_id
       WHERE ai.active = 1 AND a.active = 1 ORDER BY a.end_date ASC`
    );
    return rows.map((r) => ({
      id: r.id, itemName: r.hex, initialBid: r.initial_bid, bestBid: r.best_bid,
      bestBidAccount: r.best_bid_account, endDate: r.end_date,
    }));
  } catch (err) {
    console.warn('[data] getAuctionItems: usando fallback —', (err as Error).message);
    return FALLBACK_AUCTIONS;
  }
}

// ---------------------------------------------------------------------------
// WORKSHOP — mw_workshop_rules — ⚠️ MODO DEMONSTRAÇÃO
// ---------------------------------------------------------------------------

export type WorkshopRule = { id: number; name: string; maxLevel: number; maxOption: number; allowAncient: boolean };

const FALLBACK_WORKSHOP: WorkshopRule[] = [
  { id: 1, name: 'Armas Nível 380+', maxLevel: 15, maxOption: 7, allowAncient: true },
];

export async function getWorkshopRules(): Promise<WorkshopRule[]> {
  try {
    const rows = await query<any>(
      `SELECT id, name, max_level, max_option, allow_ancient FROM mw_workshop_rules WHERE active = 1 ORDER BY sequence ASC`
    );
    return rows.map((r) => ({ id: r.id, name: r.name, maxLevel: r.max_level, maxOption: r.max_option, allowAncient: !!r.allow_ancient }));
  } catch (err) {
    console.warn('[data] getWorkshopRules: usando fallback —', (err as Error).message);
    return FALLBACK_WORKSHOP;
  }
}

// ---------------------------------------------------------------------------
// MENSAGENS — mw_messages (requer login)
// ---------------------------------------------------------------------------

export type Message = { id: number; title: string; message: string; createDate: string };

export async function getMyMessages(account: string): Promise<Message[]> {
  try {
    const rows = await query<any>(
      `SELECT id, title, message, create_date FROM mw_messages WHERE account = @account ORDER BY create_date DESC`,
      { account }
    );
    return rows.map((r) => ({ id: r.id, title: r.title, message: r.message, createDate: r.create_date }));
  } catch (err) {
    console.warn('[data] getMyMessages: sem dados (banco indisponível) —', (err as Error).message);
    return [];
  }
}

// ---------------------------------------------------------------------------
// HELPDESK / TICKETS — mw_helpdesk_tickets (requer login)
// ---------------------------------------------------------------------------

export type Ticket = { id: number; subject: string; department: string; status: string; createDate: string };

export async function getMyTickets(account: string): Promise<Ticket[]> {
  try {
    const rows = await query<any>(
      `SELECT id, subject, department, status, create_date FROM mw_helpdesk_tickets WHERE account = @account ORDER BY create_date DESC`,
      { account }
    );
    return rows.map((r) => ({ id: r.id, subject: r.subject, department: r.department, status: r.status, createDate: r.create_date }));
  } catch (err) {
    console.warn('[data] getMyTickets: sem dados (banco indisponível) —', (err as Error).message);
    return [];
  }
}

// ---------------------------------------------------------------------------
// INDICAÇÃO — mw_indication_goals + mw_indication_rewards (requer login)
// ---------------------------------------------------------------------------

export type IndicationGoal = { id: number; goal: number; coin: string; amount: number };

export async function getIndicationGoals(): Promise<IndicationGoal[]> {
  try {
    const rows = await query<any>(`SELECT id, goal, coin, amount FROM mw_indication_goals ORDER BY goal ASC`);
    return rows.map((r) => ({ id: r.id, goal: r.goal, coin: r.coin, amount: r.amount }));
  } catch (err) {
    console.warn('[data] getIndicationGoals: usando fallback —', (err as Error).message);
    return [{ id: 1, goal: 5, coin: 'Creditos', amount: 50 }];
  }
}

export async function getMyIndicationCount(account: string): Promise<number> {
  try {
    const rows = await query<any>(
      `SELECT COUNT(*) AS total FROM mw_indication_rewards WHERE account = @account`,
      { account }
    );
    return rows[0]?.total ?? 0;
  } catch (err) {
    console.warn('[data] getMyIndicationCount: sem dados (banco indisponível) —', (err as Error).message);
    return 0;
  }
}

// ---------------------------------------------------------------------------
// DROPS RECENTES — tabela de log de drops/eventos do servidor
// ---------------------------------------------------------------------------

export type RecentDrop = {
  player: string;
  item: string;
  source: 'Drop' | 'Roleta' | 'Evento' | 'Boss';
};

const FALLBACK_DROPS: RecentDrop[] = [
  { player: 'Ignis',    item: 'Wings of Storm',        source: 'Drop'  },
  { player: 'Cinza',    item: 'Box of Kundun +5',       source: 'Roleta'},
  { player: 'Ashborn',  item: 'Jewel of Creation x5',   source: 'Evento'},
  { player: 'Voraz',    item: 'Excellent Sword',         source: 'Drop'  },
  { player: 'MirageQ',  item: 'Ancient Set Piece',       source: 'Boss'  },
  { player: 'DarkKing', item: 'Box of Luck',             source: 'Roleta'},
  { player: 'pvpbk',    item: 'Cape of Lord',            source: 'Drop'  },
  { player: 'Widow',    item: 'Wings of Spirits',        source: 'Evento'},
];

export async function getRecentDrops(limit = 10): Promise<RecentDrop[]> {
  try {
    // Tenta buscar do log de drops do emulador Takumi (mw_drop_log ou similar)
    const rows = await query<any>(
      `SELECT TOP (@limit) player_name, item_name, source FROM mw_drop_log ORDER BY id DESC`,
      { limit }
    );
    return rows.map((r: any) => ({
      player: r.player_name,
      item: r.item_name,
      source: r.source ?? 'Drop',
    }));
  } catch {
    return FALLBACK_DROPS.slice(0, limit);
  }
}

// ---------------------------------------------------------------------------
// TOP DOADORES — ranking de quem mais doou
// ---------------------------------------------------------------------------

export type DonorRow = { pos: number; account: string; total: number };

const FALLBACK_DONORS: DonorRow[] = [
  { pos: 1, account: 'Ignis',   total: 850  },
  { pos: 2, account: 'pvpbk',   total: 620  },
  { pos: 3, account: 'Cinza',   total: 440  },
  { pos: 4, account: 'Ashborn', total: 310  },
  { pos: 5, account: 'Widow',   total: 275  },
];

export async function getTopDonors(limit = 10): Promise<DonorRow[]> {
  try {
    const rows = await query<any>(
      `SELECT TOP (@limit) account, SUM(amount) AS total FROM mw_donations WHERE status='approved' GROUP BY account ORDER BY total DESC`,
      { limit }
    );
    return rows.map((r: any, i: number) => ({ pos: i + 1, account: r.account, total: r.total }));
  } catch {
    return FALLBACK_DONORS.slice(0, limit);
  }
}

// ---------------------------------------------------------------------------
// MEUS PERSONAGENS — Character table do banco MU Online
// ---------------------------------------------------------------------------

export type MyCharacter = {
  name: string;
  klass: string;
  level: number;
  resets: number;
};

export async function getMyCharacters(account: string): Promise<MyCharacter[]> {
  try {
    const rows = await query<any>(
      `SELECT Name, Class, cLevel, ResetCount FROM Character WHERE AccountID = @account ORDER BY ResetCount DESC`,
      { account }
    );
    return rows.map((r: any) => ({
      name: r.Name,
      klass: classIdToName(r.Class),
      level: r.cLevel ?? 0,
      resets: r.ResetCount ?? 0,
    }));
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// HISTÓRICO DE TRANSAÇÕES
// ---------------------------------------------------------------------------

export type Transaction = {
  id: number;
  type: string;
  description: string;
  amount: number;
  coin: string;
  status: string;
  createDate: string;
};

export async function getMyTransactions(account: string): Promise<Transaction[]> {
  try {
    const rows = await query<any>(
      `SELECT TOP 50 id, type, description, amount, coin, status, create_date FROM mw_transactions WHERE account = @account ORDER BY create_date DESC`,
      { account }
    );
    return rows.map((r: any) => ({
      id: r.id,
      type: r.type,
      description: r.description,
      amount: r.amount,
      coin: r.coin,
      status: r.status,
      createDate: r.create_date,
    }));
  } catch {
    return [];
  }
}


// ---------------------------------------------------------------------------
// ROLETA
// ---------------------------------------------------------------------------

export type RouletteConfig = {
  probLendario: number;
  probEpico: number;
  probRaro: number;
  probComum: number;
  custo: number;
  moeda: string;
  duracao: number;
  premios: string;
};

export type RoulettePremio = {
  section: number;
  index: number;
  raridade: string;
  nome: string;
};

export type RouletteResult = {
  premio: string;
  raridade: string;
  section?: number;
  index?: number;
};

export type RouletteLogEntry = {
  id: number;
  account: string;
  premio: string;
  raridade: string;
  custo: number;
  created_at: string;
};

async function getSiteConfigValue(key: string): Promise<string | null> {
  try {
    const rows = await query<any>(
      `SELECT config_value FROM site_config WHERE config_key = @key`,
      { key }
    );
    return rows.length > 0 ? rows[0].config_value : null;
  } catch {
    return null;
  }
}

export async function getRouletteConfig(): Promise<RouletteConfig> {
  try {
    const [probLendario, probEpico, probRaro, probComum, custo, moeda, duracao, premiosRaw] = await Promise.all([
      getSiteConfigValue('roleta_prob_lendario'),
      getSiteConfigValue('roleta_prob_epico'),
      getSiteConfigValue('roleta_prob_raro'),
      getSiteConfigValue('roleta_prob_comum'),
      getSiteConfigValue('roleta_custo'),
      getSiteConfigValue('roleta_moeda'),
      getSiteConfigValue('roleta_duracao'),
      getSiteConfigValue('roleta_premios'),
    ]);

    return {
      probLendario: probLendario ? parseFloat(probLendario) : 0.02,
      probEpico: probEpico ? parseFloat(probEpico) : 0.08,
      probRaro: probRaro ? parseFloat(probRaro) : 0.20,
      probComum: probComum ? parseFloat(probComum) : 0.70,
      custo: custo ? parseInt(custo, 10) : 500,
      moeda: moeda || 'WCoinC',
      duracao: duracao ? parseInt(duracao, 10) : 86400,
      premios: premiosRaw || '[]',
    };
  } catch {
    return {
      probLendario: 0.02,
      probEpico: 0.08,
      probRaro: 0.20,
      probComum: 0.70,
      custo: 500,
      moeda: 'WCoinC',
      duracao: 86400,
      premios: '[]',
    };
  }
}

function sortearRaridade(config: RouletteConfig): string {
  const rand = Math.random();
  let acum = 0;
  const raridades: { chave: string; prob: number }[] = [
    { chave: 'lendario', prob: config.probLendario },
    { chave: 'epico', prob: config.probEpico },
    { chave: 'raro', prob: config.probRaro },
    { chave: 'comum', prob: config.probComum },
  ];
  for (const r of raridades) {
    acum += r.prob;
    if (rand < acum) return r.chave;
  }
  return 'comum';
}

function sortearPremio(premios: RoulettePremio[], raridade: string): RoulettePremio | null {
  const filtrados = premios.filter((p) => p.raridade === raridade);
  if (filtrados.length === 0) return null;
  return filtrados[Math.floor(Math.random() * filtrados.length)];
}

export async function spinRoulette(account: string): Promise<RouletteResult> {
  try {
    const config = await getRouletteConfig();

    // Parse premios
    let premios: RoulettePremio[] = [];
    try {
      premios = JSON.parse(config.premios);
    } catch {
      premios = [];
    }
    if (!Array.isArray(premios)) premios = [];

    // Sortear raridade
    const raridade = sortearRaridade(config);

    // Sortear premio dentro da raridade
    const premioSorteado = sortearPremio(premios, raridade);

    // Se nao achou premio na raridade, tenta qualquer um
    const premioFinal = premioSorteado || (premios.length > 0 ? premios[Math.floor(Math.random() * premios.length)] : null);

    if (!premioFinal) {
      return { premio: 'Nenhum premio disponivel', raridade };
    }

    const nomePremio = `${premioFinal.nome || `Item #${premioFinal.section}-${premioFinal.index}`}`;

    // Descontar custo da moeda do jogador
    const moeda = config.moeda;
    const custo = config.custo;

    if (moeda === 'WCoinC' || moeda === 'WCoinP' || moeda === 'GoblinPoint') {
      await query(
        `UPDATE MEMB_INFO SET ${moeda} = ${moeda} - @custo WHERE memb___id = @account AND ${moeda} >= @custo`,
        { account, custo }
      );
    }

    // Registrar no log
    await query(
      `INSERT INTO mw_roulette_log (account, premio, raridade, custo) VALUES (@account, @premio, @raridade, @custo)`,
      { account, premio: nomePremio, raridade, custo }
    );

    // Se for item (section e index definidos), inserir em CashShopInventory
    if (premioFinal.section !== undefined && premioFinal.index !== undefined) {
      const mainItemCode = premioFinal.section * 512 + premioFinal.index;
      await query(
        `INSERT INTO CashShopInventory (MainItemCode, AccountID, InventoryType, PackageMainIndex, ProductBaseIndex, ProductMainIndex, CoinValue, ProductType, GiftName)
         VALUES (@mainItemCode, @account, 0, 1, @section, @index, 0, 0, 'Roleta')`,
        {
          mainItemCode,
          account,
          section: premioFinal.section,
          index: premioFinal.index,
        }
      );
    }

    return { premio: nomePremio, raridade, section: premioFinal.section, index: premioFinal.index };
  } catch {
    return { premio: 'Item Exemplo +0', raridade: 'comum' };
  }
}

export async function getRouletteHistory(account: string, limit = 10): Promise<RouletteLogEntry[]> {
  try {
    const rows = await query<any>(
      `SELECT TOP (@limit) id, account, premio, raridade, custo, created_at FROM mw_roulette_log WHERE account = @account ORDER BY id DESC`,
      { account, limit }
    );
    return rows.map((r: any) => ({
      id: r.id,
      account: r.account,
      premio: r.premio,
      raridade: r.raridade,
      custo: r.custo,
      created_at: r.created_at,
    }));
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// BOSS KILLS — fallback
// ---------------------------------------------------------------------------
export type BossKillRow = { pos: number; player: string; boss: string; kills: number };

const FALLBACK_BOSS: BossKillRow[] = [
  { pos: 1, player: 'Ignis', boss: 'Kundun', kills: 342 },
  { pos: 2, player: 'Bloodfang', boss: 'Selupan', kills: 298 },
  { pos: 3, player: 'MirageQ', boss: 'Erohim', kills: 271 },
  { pos: 4, player: 'Ashborn', boss: 'Rei Kundun', kills: 254 },
  { pos: 5, player: 'Widow', boss: 'Genocider', kills: 233 },
];

export async function getBossKills(limit = 20): Promise<BossKillRow[]> {
  try {
    const rows = await query<any>(
      'SELECT TOP (@limit) CharacterName, BossName, KillCount FROM BossKillLog ORDER BY KillCount DESC',
      { limit }
    );
    return rows.map((r: any, i: number) => ({ pos: i + 1, player: r.CharacterName, boss: r.BossName, kills: r.KillCount ?? 0 }));
  } catch {
    return FALLBACK_BOSS.slice(0, limit);
  }
}

// ---------------------------------------------------------------------------
// INVASAO KILLS — fallback
// ---------------------------------------------------------------------------
export type InvasionKillRow = { pos: number; player: string; invasao: string; kills: number };

const FALLBACK_INVASION: InvasionKillRow[] = [
  { pos: 1, player: 'Ignis', invasao: 'Golden Invasion', kills: 512 },
  { pos: 2, player: 'Bloodfang', invasao: 'Blood Castle', kills: 487 },
  { pos: 3, player: 'MirageQ', invasao: 'Red Dragon', kills: 455 },
  { pos: 4, player: 'ShadowLord', invasao: 'White Wizard', kills: 431 },
  { pos: 5, player: 'Widow', invasao: 'Golden Invasion', kills: 398 },
];

export async function getInvasionKills(limit = 20): Promise<InvasionKillRow[]> {
  try {
    const rows = await query<any>(
      'SELECT TOP (@limit) CharacterName, InvasionName, KillCount FROM InvasionKillLog ORDER BY KillCount DESC',
      { limit }
    );
    return rows.map((r: any, i: number) => ({ pos: i + 1, player: r.CharacterName, invasao: r.InvasionName, kills: r.KillCount ?? 0 }));
  } catch {
    return FALLBACK_INVASION.slice(0, limit);
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { getPool, sql } from '@/lib/db';

async function checkAuth(token: string | null): Promise<string | null> {
  if (!token) return null;
  try {
    const payload = JSON.parse(Buffer.from(token, 'base64').toString());
    if (Date.now() - payload.t > 86400000) return null;
    const pool = await getPool();
    const result = await pool
      .request()
      .input('u', sql.VarChar, payload.u)
      .query('SELECT memb___id FROM MEMB_INFO WHERE memb___id = @u');
    if (!result.recordset[0]) return null;
    return payload.u;
  } catch {
    return null;
  }
}

export type RouletteItem = {
  id: number;
  name: string;
  icon: string | null;
  rarity: string;
  coinType: string;
  coinAmount: number;
  probability: number;
};

export type RouletteConfig = {
  id: number;
  name: string;
  description: string;
  price: number;
  coin: string;
  items: RouletteItem[];
};

export type RouletteResult = {
  win: boolean;
  item?: RouletteItem;
  error?: string;
};

function getDefaultItems(): RouletteItem[] {
  return [
    { id: 1, name: 'Box of Luck', icon: '/icons/box-of-luck.png', rarity: 'common', coinType: 'WCoinC', coinAmount: 5, probability: 30 },
    { id: 2, name: 'Jewel of Bless x5', icon: '/icons/job.png', rarity: 'common', coinType: 'WCoinC', coinAmount: 10, probability: 25 },
    { id: 3, name: 'Jewel of Soul x3', icon: '/icons/jos.png', rarity: 'common', coinType: 'WCoinC', coinAmount: 15, probability: 20 },
    { id: 4, name: 'Excellent Ring', icon: '/icons/excellent-ring.png', rarity: 'rare', coinType: 'WCoinC', coinAmount: 30, probability: 12 },
    { id: 5, name: 'Ancient Gloves', icon: '/icons/ancient-gloves.png', rarity: 'rare', coinType: 'WCoinC', coinAmount: 50, probability: 7 },
    { id: 6, name: 'Wings of Storm', icon: '/icons/wings-storm.png', rarity: 'epic', coinType: 'WCoinC', coinAmount: 100, probability: 4 },
    { id: 7, name: 'Cape of Lord', icon: '/icons/cape-lord.png', rarity: 'epic', coinType: 'WCoinC', coinAmount: 200, probability: 1.5 },
    { id: 8, name: 'Dark Phoenix Set', icon: '/icons/dark-phoenix.png', rarity: 'legendary', coinType: 'WCoinC', coinAmount: 500, probability: 0.5 },
  ];
}

function getDefaultRouletteConfig(): RouletteConfig {
  return { id: 0, name: 'Roleta da Sorte', description: 'Gire e ganhe premios incriveis!', price: 10, coin: 'WCoinC', items: getDefaultItems() };
}

export async function spinRoulette(account: string, configId?: number): Promise<RouletteResult> {
  try {
    const pool = await getPool();
    let configQuery: string;
    let configReq;
    if (configId) {
      configQuery = 'SELECT id, name, price, coin FROM mw_roulette_config WHERE id = @configId AND active = 1';
      configReq = pool.request().input('configId', sql.Int, configId);
    } else {
      configQuery = 'SELECT TOP 1 id, name, price, coin FROM mw_roulette_config WHERE active = 1 ORDER BY id DESC';
      configReq = pool.request();
    }
    const configResult = await configReq.query(configQuery);
    const config = configResult.recordset[0];
    if (!config) return await doSpinWithConfig(pool, account, getDefaultRouletteConfig());
    const itemsResult = await pool
      .request()
      .input('configId', sql.Int, config.id)
      .query('SELECT id, name, icon, rarity, coin_type, coin_amount, probability FROM mw_roulette_items WHERE config_id = @configId ORDER BY id');
    const items: RouletteItem[] = itemsResult.recordset.map((r: any) => ({
      id: r.id, name: r.name, icon: r.icon, rarity: r.rarity,
      coinType: r.coin_type, coinAmount: r.coin_amount, probability: r.probability,
    }));
    const cfg: RouletteConfig = { id: config.id, name: config.name, description: '', price: config.price, coin: config.coin, items: items.length > 0 ? items : getDefaultItems() };
    return await doSpinWithConfig(pool, account, cfg);
  } catch (err) {
    console.error('[roulette] spinRoulette erro:', (err as Error).message);
    return { win: false, error: 'Erro interno ao processar giro. Tente novamente.' };
  }
}

async function doSpinWithConfig(pool: any, account: string, config: RouletteConfig): Promise<RouletteResult> {
  const balanceResult = await pool
    .request()
    .input('account', sql.VarChar, account)
    .query('SELECT memb___id, ISNULL(WCoinC,0) AS WCoinC, ISNULL(WCoinP,0) AS WCoinP, ISNULL(GoblinPoint,0) AS GoblinPoint FROM MEMB_INFO WHERE memb___id = @account');
  const user = balanceResult.recordset[0];
  if (!user) return { win: false, error: 'Conta nao encontrada.' };
  let currentBalance = 0;
  if (config.coin === 'WCoinC') currentBalance = user.WCoinC ?? 0;
  else if (config.coin === 'WCoinP') currentBalance = user.WCoinP ?? 0;
  else if (config.coin === 'GoblinPoint') currentBalance = user.GoblinPoint ?? 0;
  else currentBalance = user.WCoinC ?? 0;
  if (currentBalance < config.price) return { win: false, error: 'Saldo insuficiente. Necessario: ' + config.price + ' ' + config.coin };
  const sortedItem = weightedRandom(config.items);
  await pool.request().input('account', sql.VarChar, account).input('amount', sql.Int, config.price).query('UPDATE MEMB_INFO SET ' + config.coin + ' = ' + config.coin + ' - @amount WHERE memb___id = @account');
  if (sortedItem.coinAmount > 0) {
    await pool.request().input('account', sql.VarChar, account).input('prizeAmount', sql.Int, sortedItem.coinAmount).query('UPDATE MEMB_INFO SET ' + sortedItem.coinType + ' = ' + sortedItem.coinType + ' + @prizeAmount WHERE memb___id = @account');
  }
  try {
    await pool.request()
      .input('account', sql.VarChar, account)
      .input('itemName', sql.NVarChar, sortedItem.name)
      .input('rarity', sql.VarChar, sortedItem.rarity)
      .input('coinType', sql.VarChar, sortedItem.coinType)
      .input('coinAmount', sql.Int, sortedItem.coinAmount)
      .input('price', sql.Int, config.price)
      .input('configId', sql.Int, config.id)
      .query('INSERT INTO mw_roulette_log (account, item_name, rarity, coin_type, coin_amount, price, config_id, create_date) VALUES (@account, @itemName, @rarity, @coinType, @coinAmount, @price, @configId, GETDATE())');
  } catch (logErr) {
    console.warn('[roulette] falha ao registrar log:', (logErr as Error).message);
  }
  return { win: true, item: sortedItem };
}

function weightedRandom(items: RouletteItem[]): RouletteItem {
  const totalWeight = items.reduce((sum, item) => sum + item.probability, 0);
  let random = Math.random() * totalWeight;
  for (const item of items) {
    random -= item.probability;
    if (random <= 0) return item;
  }
  return items[items.length - 1];
}

export async function POST(req: NextRequest) {
  const username = await checkAuth(req.headers.get('x-auth-token'));
  if (!username) return NextResponse.json({ success: false, error: 'Token invalido ou expirado' }, { status: 401 });
  let body: any;
  try { body = await req.json(); }
  catch { return NextResponse.json({ success: false, error: 'Requisicao invalida' }, { status: 400 }); }
  const configId: number | undefined = body.configId ? Number(body.configId) : undefined;
  try {
    const result = await spinRoulette(username, configId);
    if (!result.win) return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    return NextResponse.json({ success: true, item: result.item });
  } catch (err: any) {
    console.error('[api/roulette/spin] erro:', err.message);
    return NextResponse.json({ success: false, error: 'Erro ao girar a roleta. Tente novamente.' }, { status: 500 });
  }
}

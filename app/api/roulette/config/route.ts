import { NextRequest, NextResponse } from 'next/server';
import { getPool, sql } from '@/lib/db';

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

export async function GET(_req: NextRequest) {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .query('SELECT TOP 1 id, name, description, price, coin FROM mw_roulette_config WHERE active = 1 ORDER BY id DESC');

    if (!result.recordset[0]) {
      return NextResponse.json({ success: true, config: getDefaultRouletteConfig() });
    }

    const row = result.recordset[0];

    const itemsResult = await pool
      .request()
      .input('configId', sql.Int, row.id)
      .query('SELECT id, name, icon, rarity, coin_type, coin_amount, probability FROM mw_roulette_items WHERE config_id = @configId ORDER BY id');

    const items: RouletteItem[] = itemsResult.recordset.map((r: any) => ({
      id: r.id,
      name: r.name,
      icon: r.icon,
      rarity: r.rarity,
      coinType: r.coin_type,
      coinAmount: r.coin_amount,
      probability: r.probability,
    }));

    const config: RouletteConfig = {
      id: row.id,
      name: row.name,
      description: row.description,
      price: row.price,
      coin: row.coin,
      items: items.length > 0 ? items : getDefaultItems(),
    };

    return NextResponse.json({ success: true, config });
  } catch (err: any) {
    console.error('[api/roulette/config] erro:', err.message);
    // Se o banco estiver indisponivel, retorna config padrao
    return NextResponse.json({ success: true, config: getDefaultRouletteConfig() });
  }
}

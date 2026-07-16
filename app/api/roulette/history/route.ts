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

export type RouletteLogEntry = {
  id: number;
  itemName: string;
  rarity: string;
  coinType: string;
  coinAmount: number;
  price: number;
  createDate: string;
};

export async function GET(req: NextRequest) {
  const username = await checkAuth(req.headers.get('x-auth-token'));
  if (!username) return NextResponse.json({ success: false, error: 'Token invalido ou expirado' }, { status: 401 });

  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('account', sql.VarChar, username)
      .query('SELECT TOP 50 id, item_name, rarity, coin_type, coin_amount, price, create_date FROM mw_roulette_log WHERE account = @account ORDER BY create_date DESC');

    const history: RouletteLogEntry[] = result.recordset.map((r: any) => ({
      id: r.id,
      itemName: r.item_name,
      rarity: r.rarity,
      coinType: r.coin_type,
      coinAmount: r.coin_amount,
      price: r.price,
      createDate: r.create_date,
    }));

    return NextResponse.json({ success: true, history });
  } catch (err: any) {
    console.error('[api/roulette/history] erro:', err.message);
    return NextResponse.json({ success: false, error: 'Erro ao buscar historico.' }, { status: 500 });
  }
}

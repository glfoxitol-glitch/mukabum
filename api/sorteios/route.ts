import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
export async function GET() {
  try {
    const pool = await getPool();
    const sorteios = await pool.request().query(
      "SELECT r.id, r.name, r.description, r.price, r.total_numbers, r.coins, " +
      "(SELECT COUNT(*) FROM mw_raffle_numbers WHERE raffle_id = r.id) AS vendidos, " +
      "r.winner, r.create_date FROM mw_raffles r WHERE r.active = 1 ORDER BY r.create_date DESC"
    );
    return NextResponse.json({ sorteios: sorteios.recordset });
  } catch (e: any) { return NextResponse.json({ error: String(e) }, { status: 500 }); }
}

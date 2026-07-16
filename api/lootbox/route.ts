import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
export async function GET() {
  try {
    const pool = await getPool();
    const boxes = await pool.request().query(
      "SELECT lb.id, lb.name, lb.description, lb.coin, lb.amount, lb.image, " +
      "(SELECT COUNT(*) FROM mw_lootboxes_account WHERE lootbox_id = lb.id) AS abertas " +
      "FROM mw_lootboxes lb WHERE lb.active = 1 ORDER BY lb.sequence"
    );
    return NextResponse.json({ caixas: boxes.recordset });
  } catch (e: any) { return NextResponse.json({ error: String(e) }, { status: 500 }); }
}

import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
export async function GET() {
  try {
    const pool = await getPool();
    const regras = await pool.request().query(
      "SELECT wr.id, wr.name, wr.max_level, wr.max_option, wr.max_excellent, wr.allow_ancient, wr.allow_refine, " +
      "wr.allow_harmony, wr.allow_socket, wp.coin, wp.prices FROM mw_workshop_rules wr " +
      "LEFT JOIN mw_workshop_rule_prices wp ON wp.rule_id = wr.id WHERE wr.active = 1 ORDER BY wr.id"
    );
    return NextResponse.json({ regras: regras.recordset });
  } catch (e: any) { return NextResponse.json({ error: String(e) }, { status: 500 }); }
}

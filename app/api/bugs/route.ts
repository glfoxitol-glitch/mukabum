import { NextRequest, NextResponse } from 'next/server';
import { getPool, sql } from '@/lib/db';
import { getSession } from '@/lib/session';

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Requisição inválida' }, { status: 400 });
  }

  const { title, description, system } = body;
  if (!title || title.trim().length < 5) return NextResponse.json({ success: false, error: 'Título muito curto' }, { status: 400 });
  if (!description || description.trim().length < 10) return NextResponse.json({ success: false, error: 'Descreva melhor o bug' }, { status: 400 });

  try {
    const session = await getSession();
    const pool = await getPool();
    await pool
      .request()
      .input('title', sql.NVarChar, title.trim())
      .input('description', sql.NVarChar, description.trim())
      .input('system', sql.VarChar, system || 'GameServer')
      .input('account', sql.VarChar, session?.username ?? null)
      .query(`
        INSERT INTO mw_trackers (title, description, is_public, status, system, create_date, account, up, down, closed)
        VALUES (@title, @description, 1, 'aberto', @system, GETDATE(), @account, 0, 0, 0)
      `);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[api/bugs] erro:', err.message);
    return NextResponse.json({ success: false, error: 'Erro ao enviar. Tente novamente.' }, { status: 500 });
  }
}

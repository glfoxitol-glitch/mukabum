import { NextRequest, NextResponse } from 'next/server';
import { getPool, sql } from '@/lib/db';

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Requisição inválida' }, { status: 400 });
  }

  const { guideId, direction } = body; // direction: 'up' | 'down'

  if (!guideId) return NextResponse.json({ success: false, error: 'guideId obrigatório' }, { status: 400 });
  if (direction !== 'up' && direction !== 'down') {
    return NextResponse.json({ success: false, error: 'direction inválido' }, { status: 400 });
  }

  try {
    const pool = await getPool();
    const ip = req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip') ?? '';

    // impede voto duplicado do mesmo IP no mesmo guia
    const already = await pool
      .request()
      .input('guideId', sql.Int, guideId)
      .input('ip', sql.VarChar, ip)
      .query(`SELECT id FROM mw_guide_votes WHERE guide_id = @guideId AND ip = @ip`);

    if (already.recordset.length > 0) {
      return NextResponse.json({ success: false, error: 'Você já votou neste guia' }, { status: 409 });
    }

    const column = direction === 'up' ? 'up' : 'down';
    await pool
      .request()
      .input('guideId', sql.Int, guideId)
      .input('ip', sql.VarChar, ip)
      .query(`
        INSERT INTO mw_guide_votes (guide_id, ip) VALUES (@guideId, @ip);
        UPDATE mw_guides SET ${column} = ${column} + 1 WHERE id = @guideId;
      `);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[api/guides/vote] erro:', err.message);
    return NextResponse.json({ success: false, error: 'Erro ao votar. Tente novamente.' }, { status: 500 });
  }
}

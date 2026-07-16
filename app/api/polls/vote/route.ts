import { NextRequest, NextResponse } from 'next/server';
import { getPool, sql } from '@/lib/db';

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Requisição inválida' }, { status: 400 });
  }

  const { pollId, answerId } = body;
  if (!pollId || !answerId) {
    return NextResponse.json({ success: false, error: 'Dados incompletos' }, { status: 400 });
  }

  try {
    const pool = await getPool();
    const ip = req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip') ?? '';

    const already = await pool
      .request()
      .input('pollId', sql.Int, pollId)
      .input('ip', sql.VarChar, ip)
      .query(`
        SELECT p.id FROM mw_polls_answers_persons p
        INNER JOIN mw_polls_answers a ON a.id = p.answer_id
        WHERE a.poll_id = @pollId AND p.ip = @ip
      `);

    if (already.recordset.length > 0) {
      return NextResponse.json({ success: false, error: 'Você já votou nesta enquete' }, { status: 409 });
    }

    await pool
      .request()
      .input('answerId', sql.Int, answerId)
      .input('ip', sql.VarChar, ip)
      .query(`
        INSERT INTO mw_polls_answers_persons (answer_id, ip) VALUES (@answerId, @ip);
        UPDATE mw_polls_answers SET total = total + 1 WHERE id = @answerId;
      `);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[api/polls/vote] erro:', err.message);
    return NextResponse.json({ success: false, error: 'Erro ao votar. Tente novamente.' }, { status: 500 });
  }
}

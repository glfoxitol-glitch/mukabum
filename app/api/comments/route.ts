import { NextRequest, NextResponse } from 'next/server';
import { getPool, sql } from '@/lib/db';

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Requisição inválida' }, { status: 400 });
  }

  const { postId, comment, author } = body;

  if (!postId) return NextResponse.json({ success: false, error: 'postId obrigatório' }, { status: 400 });
  if (!comment || comment.trim().length < 2) return NextResponse.json({ success: false, error: 'Comentário muito curto' }, { status: 400 });
  if (!author || author.trim().length < 2) return NextResponse.json({ success: false, error: 'Informe seu nome' }, { status: 400 });

  try {
    const pool = await getPool();
    const ip = req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip') ?? '';
    await pool
      .request()
      .input('postId', sql.Int, postId)
      .input('comment', sql.NVarChar, comment.trim())
      .input('author', sql.VarChar, author.trim())
      .input('ip', sql.VarChar, ip)
      .query(`
        INSERT INTO mw_posts_comments (comment, author, ip, create_date, post_id)
        VALUES (@comment, @author, @ip, GETDATE(), @postId)
      `);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[api/comments] erro ao salvar comentário:', err.message);
    return NextResponse.json(
      { success: false, error: 'Erro ao enviar comentário. Tente novamente.' },
      { status: 500 }
    );
  }
}

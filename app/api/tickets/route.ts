import { NextRequest, NextResponse } from 'next/server';
import { getPool, sql } from '@/lib/db';
import { getSession } from '@/lib/session';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ success: false, error: 'Faça login primeiro' }, { status: 401 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Requisição inválida' }, { status: 400 });
  }

  const { department, subject, message } = body;
  if (!subject || subject.trim().length < 5) return NextResponse.json({ success: false, error: 'Assunto muito curto' }, { status: 400 });
  if (!message || message.trim().length < 10) return NextResponse.json({ success: false, error: 'Descreva melhor sua solicitação' }, { status: 400 });

  try {
    const pool = await getPool();
    await pool
      .request()
      .input('department', sql.VarChar, department || 'Geral')
      .input('subject', sql.NVarChar, subject.trim())
      .input('message', sql.NVarChar, message.trim())
      .input('account', sql.VarChar, session.username)
      .query(`
        INSERT INTO mw_helpdesk_tickets (department, subject, message, create_date, status, account)
        VALUES (@department, @subject, @message, GETDATE(), 'aberto', @account)
      `);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[api/tickets] erro:', err.message);
    return NextResponse.json({ success: false, error: 'Erro ao criar ticket. Tente novamente.' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { getPool, sql } from '@/lib/db';
import { createSession } from '@/lib/session';

// ✅ Senha em texto puro confirmada (ver app/api/register/route.ts) — a
// comparação abaixo é direta, sem hash, pra bater com o que o GameServer espera.

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Requisição inválida' }, { status: 400 });
  }

  const { username, password } = body;
  if (!username || !password) {
    return NextResponse.json({ success: false, error: 'Preencha usuário e senha' }, { status: 400 });
  }

  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('username', sql.VarChar, username)
      .query(`SELECT memb___id, memb__pwd FROM MEMB_INFO WHERE memb___id = @username`);

    const account = result.recordset[0];
    if (!account || account.memb__pwd !== password) {
      return NextResponse.json({ success: false, error: 'Usuário ou senha incorretos' }, { status: 401 });
    }

    await createSession(account.memb___id);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[api/login] erro:', err.message);
    return NextResponse.json({ success: false, error: 'Erro ao entrar. Tente novamente.' }, { status: 500 });
  }
}

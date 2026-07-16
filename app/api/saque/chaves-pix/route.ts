import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { query } from '@/lib/db';

const VALID_TYPES = ['cpf', 'email', 'telefone', 'aleatoria'];

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }

  const rows = await query<any>(
    `SELECT id, pix_key, pix_key_type, is_default, created_at
     FROM mw_pix_keys WHERE account = @account ORDER BY is_default DESC, created_at DESC`,
    { account: session.username }
  );
  return NextResponse.json({ keys: rows });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const pixKey = String(body?.pixKey || '').trim();
  const pixKeyType = String(body?.pixKeyType || '').trim();
  const isDefault = Boolean(body?.isDefault);

  if (!pixKey || !VALID_TYPES.includes(pixKeyType)) {
    return NextResponse.json({ error: 'Chave PIX ou tipo inválido.' }, { status: 400 });
  }

  const account = session.username;

  const existing = await query<any>(`SELECT id FROM mw_pix_keys WHERE account = @account`, { account });
  const shouldBeDefault = isDefault || existing.length === 0;

  if (shouldBeDefault) {
    await query(`UPDATE mw_pix_keys SET is_default = 0 WHERE account = @account`, { account });
  }

  const inserted = await query<any>(
    `INSERT INTO mw_pix_keys (account, pix_key, pix_key_type, is_default)
     OUTPUT INSERTED.id
     VALUES (@account, @pixKey, @pixKeyType, @isDefault)`,
    { account, pixKey, pixKeyType, isDefault: shouldBeDefault }
  );

  return NextResponse.json({ id: inserted[0].id });
}

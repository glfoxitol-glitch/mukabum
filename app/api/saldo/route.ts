import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getBalance, getBalanceLog } from '@/lib/balance';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }

  const [balance, log] = await Promise.all([
    getBalance(session.username),
    getBalanceLog(session.username),
  ]);

  return NextResponse.json({ balance, log });
}

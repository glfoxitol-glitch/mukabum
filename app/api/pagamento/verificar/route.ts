import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }

  const pedidoId = Number(req.nextUrl.searchParams.get('pedidoId'));
  if (!pedidoId || Number.isNaN(pedidoId)) {
    return NextResponse.json({ error: 'pedidoId inválido.' }, { status: 400 });
  }

  const rows = await query<any>(
    `SELECT id, account, status, expires_at FROM mw_pedidos WHERE id = @pedidoId`,
    { pedidoId }
  );
  const pedido = rows[0];
  if (!pedido || pedido.account !== session.username) {
    return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });
  }

  let status = pedido.status;
  if (status === 'pending' && new Date(pedido.expires_at) < new Date()) {
    await query(`UPDATE mw_pedidos SET status = 'expired' WHERE id = @pedidoId`, { pedidoId });
    status = 'expired';
  }

  return NextResponse.json({ status });
}

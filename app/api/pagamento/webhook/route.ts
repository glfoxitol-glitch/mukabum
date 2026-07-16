import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { mpPayment } from '@/lib/mercadopago';
import { deliverPedido } from '@/lib/delivery';

// Notificação do Mercado Pago. Nunca confiamos no corpo da notificação em si —
// ele só nos diz "olha o pagamento X", e buscamos o status oficial direto na
// API do Mercado Pago antes de marcar qualquer coisa como paga.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const url = new URL(req.url);

  const paymentId =
    body?.data?.id ||
    url.searchParams.get('data.id') ||
    (url.searchParams.get('topic') === 'payment' ? url.searchParams.get('id') : null);

  const type = body?.type || url.searchParams.get('type') || url.searchParams.get('topic');
  if (type && type !== 'payment') {
    return NextResponse.json({ ok: true });
  }
  if (!paymentId) {
    return NextResponse.json({ ok: true });
  }

  let payment;
  try {
    payment = await mpPayment.get({ id: String(paymentId) });
  } catch (err) {
    console.error('[pagamento/webhook] erro ao buscar pagamento no Mercado Pago:', err);
    return NextResponse.json({ error: 'Falha ao consultar pagamento.' }, { status: 502 });
  }

  const pedidos = await query<any>(`SELECT id, status FROM mw_pedidos WHERE mp_payment_id = @paymentId`, {
    paymentId: String(paymentId),
  });
  const pedido = pedidos[0];
  if (!pedido) {
    // Pagamento não corresponde a um pedido nosso — ignora.
    return NextResponse.json({ ok: true });
  }
  if (pedido.status === 'paid') {
    return NextResponse.json({ ok: true });
  }

  if (payment.status === 'approved') {
    await query(`UPDATE mw_pedidos SET status = 'paid', paid_at = GETDATE() WHERE id = @id`, { id: pedido.id });
    await deliverPedido(pedido.id);
  } else if (payment.status === 'rejected' || payment.status === 'cancelled') {
    await query(`UPDATE mw_pedidos SET status = 'failed' WHERE id = @id`, { id: pedido.id });
  }

  return NextResponse.json({ ok: true });
}

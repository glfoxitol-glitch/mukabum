import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { query } from '@/lib/db';
import { getBalance, deductBalance, addBalance } from '@/lib/balance';
import { sendPix } from '@/lib/pix';

const MIN_SAQUE = 50;
const TAXA = 0.15;

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const amount = Number(body?.amount);
  const pixKeyId = Number(body?.pixKeyId);

  if (!amount || Number.isNaN(amount) || amount < MIN_SAQUE) {
    return NextResponse.json({ error: `Valor mínimo de saque é R$ ${MIN_SAQUE.toFixed(2)}.` }, { status: 400 });
  }
  if (!pixKeyId || Number.isNaN(pixKeyId)) {
    return NextResponse.json({ error: 'Selecione uma chave PIX.' }, { status: 400 });
  }

  const account = session.username;

  const keys = await query<any>(
    `SELECT id, pix_key, pix_key_type FROM mw_pix_keys WHERE id = @pixKeyId AND account = @account`,
    { pixKeyId, account }
  );
  const pixKeyRow = keys[0];
  if (!pixKeyRow) {
    return NextResponse.json({ error: 'Chave PIX não encontrada.' }, { status: 404 });
  }

  const balance = await getBalance(account);
  if (balance < amount) {
    return NextResponse.json({ error: 'Saldo insuficiente.' }, { status: 400 });
  }

  const fee = Number((amount * TAXA).toFixed(2));
  const netAmount = Number((amount - fee).toFixed(2));

  const inserted = await query<any>(
    `INSERT INTO mw_saques (account, amount, fee, net_amount, pix_key, pix_key_type, status)
     OUTPUT INSERTED.id
     VALUES (@account, @amount, @fee, @netAmount, @pixKey, @pixKeyType, 'pending')`,
    { account, amount, fee, netAmount, pixKey: pixKeyRow.pix_key, pixKeyType: pixKeyRow.pix_key_type }
  );
  const saqueId = inserted[0].id;

  await deductBalance(account, amount, 'saque', saqueId, `Saque #${saqueId}`);

  try {
    const result = await sendPix(netAmount, pixKeyRow.pix_key, `Saque MukaBum #${saqueId}`);
    if (!result.success) throw new Error('sendPix retornou falha');
    await query(
      `UPDATE mw_saques SET status = 'paid', mp_payment_id = @mpPaymentId, paid_at = GETDATE() WHERE id = @saqueId`,
      { saqueId, mpPaymentId: result.mpPaymentId }
    );
  } catch (err) {
    console.error('[saque/solicitar] erro ao enviar PIX:', err);
    await query(`UPDATE mw_saques SET status = 'failed' WHERE id = @saqueId`, { saqueId });
    await addBalance(account, amount, 'estorno_saque', saqueId, `Estorno do saque #${saqueId}`);
    return NextResponse.json({ error: 'Não foi possível processar o saque. Seu saldo foi estornado.' }, { status: 502 });
  }

  return NextResponse.json({ saqueId, amount, fee, netAmount, status: 'paid' });
}

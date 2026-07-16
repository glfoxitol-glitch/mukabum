import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getSession } from '@/lib/session';
import { query } from '@/lib/db';
import { mpPayment } from '@/lib/mercadopago';

const PIX_EXPIRATION_MINUTES = 30;

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Você precisa estar logado para comprar.' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const packageId = Number(body?.packageId);
  if (!packageId || Number.isNaN(packageId)) {
    return NextResponse.json({ error: 'packageId inválido.' }, { status: 400 });
  }

  const packages = await query<any>(
    `SELECT id, package, price FROM mw_packages WHERE id = @packageId AND active = 1`,
    { packageId }
  );
  const pkg = packages[0];
  if (!pkg) {
    return NextResponse.json({ error: 'Pacote não encontrado.' }, { status: 404 });
  }

  const account = session.username;
  const memb = await query<any>(`SELECT mail_addr FROM MEMB_INFO WHERE memb___id = @account`, { account });
  const payerEmail = memb[0]?.mail_addr || `${account}@mukabum.invalid`;

  const expiresAt = new Date(Date.now() + PIX_EXPIRATION_MINUTES * 60 * 1000);

  let mpResult;
  try {
    mpResult = await mpPayment.create({
      body: {
        transaction_amount: Number(pkg.price),
        description: `MuKaBum — ${pkg.package}`,
        payment_method_id: 'pix',
        payer: { email: payerEmail },
        date_of_expiration: expiresAt.toISOString(),
        metadata: { account, package_id: pkg.id },
      },
      requestOptions: { idempotencyKey: randomUUID() },
    });
  } catch (err) {
    console.error('[pagamento/criar] erro ao criar pagamento no Mercado Pago:', err);
    return NextResponse.json({ error: 'Não foi possível iniciar o pagamento. Tente novamente.' }, { status: 502 });
  }

  const txData = mpResult.point_of_interaction?.transaction_data;
  const pixCode = txData?.qr_code;
  const pixQrCode = txData?.qr_code_base64;

  if (!pixCode || !mpResult.id) {
    console.error('[pagamento/criar] resposta do Mercado Pago sem dados de PIX:', mpResult);
    return NextResponse.json({ error: 'Mercado Pago não retornou os dados do PIX.' }, { status: 502 });
  }

  const inserted = await query<any>(
    `INSERT INTO mw_pedidos (account, package_id, amount, status, mp_payment_id, pix_code, pix_qrcode, expires_at)
     OUTPUT INSERTED.id
     VALUES (@account, @packageId, @amount, 'pending', @mpPaymentId, @pixCode, @pixQrCode, @expiresAt)`,
    {
      account,
      packageId: pkg.id,
      amount: pkg.price,
      mpPaymentId: String(mpResult.id),
      pixCode,
      pixQrCode,
      expiresAt,
    }
  );

  return NextResponse.json({
    pedidoId: inserted[0].id,
    pixCode,
    pixQrCode,
    expiration: expiresAt.toISOString(),
  });
}

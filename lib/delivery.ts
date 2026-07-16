import { query } from './db';
import { addBalance } from './balance';

// ============================================================================
// Entrega do que foi comprado após confirmação de pagamento.
//
// VIP: mw_vip é uma tabela nova (não existia no schema mapeado pelo Hermes) —
// ela só registra o status de VIP do lado do site. Para o jogo respeitar isso
// de verdade (taxas de sucesso maiores, reset no local, etc.), o GameServer/
// emulador precisa ser configurado para consultar essa tabela. Sem esse passo
// do lado do emulador, o jogador paga mas não recebe o benefício in-game.
//
// Créditos (pacotes com coins > 0): creditados direto em mw_balance (saldo
// sacável), não em créditos in-game — mw_packages.coins precisa existir
// (ALTER TABLE mw_packages ADD coins DECIMAL(10,2) NOT NULL DEFAULT 0).
// ============================================================================

export async function grantVip(account: string, vipDays: number): Promise<void> {
  const existing = await query<any>(`SELECT vip_until FROM mw_vip WHERE account = @account`, { account });
  const now = new Date();
  const base = existing[0]?.vip_until && new Date(existing[0].vip_until) > now
    ? new Date(existing[0].vip_until)
    : now;
  const vipUntil = new Date(base.getTime() + vipDays * 24 * 60 * 60 * 1000);

  if (existing.length > 0) {
    await query(`UPDATE mw_vip SET vip_until = @vipUntil WHERE account = @account`, { account, vipUntil });
  } else {
    await query(`INSERT INTO mw_vip (account, vip_until) VALUES (@account, @vipUntil)`, { account, vipUntil });
  }
}

export async function deliverPedido(pedidoId: number): Promise<void> {
  const rows = await query<any>(
    `SELECT p.id, p.account, p.delivered, pk.package, pk.vipdays, pk.coins
     FROM mw_pedidos p
     INNER JOIN mw_packages pk ON pk.id = p.package_id
     WHERE p.id = @pedidoId`,
    { pedidoId }
  );
  const pedido = rows[0];
  if (!pedido || pedido.delivered) return;

  if (pedido.vipdays) {
    await grantVip(pedido.account, pedido.vipdays);
  }
  if (pedido.coins > 0) {
    await addBalance(pedido.account, pedido.coins, 'compra_pacote', pedido.id, `Compra do pacote "${pedido.package}"`);
  }

  if (pedido.vipdays || pedido.coins > 0) {
    await query(`UPDATE mw_pedidos SET delivered = 1 WHERE id = @pedidoId`, { pedidoId });
  } else {
    console.warn(
      `[delivery] pedido ${pedidoId} (conta ${pedido.account}) pago mas SEM entrega automática — ` +
      `pacote sem vipdays e sem coins. Creditar manualmente.`
    );
  }
}

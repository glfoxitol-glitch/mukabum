// ============================================================================
// Envio de PIX de saque — STUB. Não integra com nenhum gateway de payout
// ainda; só simula uma confirmação imediata pra destravar o fluxo de saque
// de ponta a ponta. Trocar por uma chamada real (Mercado Pago Payouts,
// PagBank, etc.) antes de operar saques de verdade.
// ============================================================================

export async function sendPix(
  amount: number,
  pixKey: string,
  description: string
): Promise<{ success: boolean; mpPaymentId: string }> {
  return { success: true, mpPaymentId: `stub_${Date.now()}` };
}

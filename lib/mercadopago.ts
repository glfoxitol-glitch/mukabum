import { MercadoPagoConfig, Payment } from 'mercadopago';

// Cliente único reaproveitado nas rotas de pagamento.
// Token vem do .env.local — nunca commitar esse arquivo.
const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN || '',
});

export const mpPayment = new Payment(client);

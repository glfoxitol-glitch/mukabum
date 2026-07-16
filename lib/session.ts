import crypto from 'crypto';
import { cookies } from 'next/headers';

// ============================================================================
// Sistema de sessão simples via cookie assinado (HMAC-SHA256).
// Não usa tabela de sessão no banco — o cookie carrega o usuário + assinatura,
// então o servidor só precisa validar a assinatura pra confiar no conteúdo.
//
// IMPORTANTE: defina SESSION_SECRET no .env.local (uma string aleatória longa)
// antes de ir pra produção. Sem isso, um valor padrão é usado (inseguro).
// ============================================================================

const SECRET = process.env.SESSION_SECRET || 'troque-este-segredo-antes-de-ir-pra-producao';
const COOKIE_NAME = 'mukabum_session';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 dias

function sign(value: string): string {
  return crypto.createHmac('sha256', SECRET).update(value).digest('hex');
}

export async function createSession(username: string) {
  const payload = JSON.stringify({ username, issuedAt: Date.now() });
  const encoded = Buffer.from(payload).toString('base64url');
  const signature = sign(encoded);
  const token = `${encoded}.${signature}`;

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    maxAge: MAX_AGE,
    path: '/',
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<{ username: string } | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;
  if (sign(encoded) !== signature) return null; // assinatura inválida — cookie adulterado

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
    return { username: payload.username };
  } catch {
    return null;
  }
}

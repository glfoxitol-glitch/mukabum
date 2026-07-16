// ============================================================================
// Validação de licença junto ao BJTempest (bjtempest.com).
//
// Compatível com o Edge Runtime (usado pelo middleware) — só usa fetch e um
// cache em memória, sem módulos exclusivos do Node.
//
// Comportamento fail-open: se a API do BJTempest não estiver configurada
// (BJTEMPEST_LICENSE_API_URL vazio) ou não responder, a licença é considerada
// válida. Isso evita que uma instabilidade de rede tire o site do ar — o
// bloqueio só acontece quando o BJTempest responde explicitamente que a
// licença está vencida/inválida.
// ============================================================================

export type LicenseStatus = 'ativa' | 'vencida' | 'expirada' | 'sem_verificacao';

export interface LicenseResult {
  valid: boolean;
  status: LicenseStatus;
  message?: string;
}

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hora
const cache = new Map<string, { result: LicenseResult; expiresAt: number }>();

const ALWAYS_ALLOWED = ['mukabum.com', 'www.mukabum.com', 'localhost', '127.0.0.1'];

function normalizeDomain(domain: string): string {
  return domain.toLowerCase().split(':')[0].trim();
}

export async function validateLicense(domain: string): Promise<LicenseResult> {
  const host = normalizeDomain(domain);

  if (ALWAYS_ALLOWED.includes(host)) {
    return { valid: true, status: 'ativa' };
  }

  const cached = cache.get(host);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }

  const apiUrl = process.env.BJTEMPEST_LICENSE_API_URL;
  if (!apiUrl) {
    return { valid: true, status: 'sem_verificacao' };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ domain: host }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return { valid: true, status: 'sem_verificacao', message: 'API do BJTempest indisponível' };
    }

    const data = await res.json();
    const result: LicenseResult = {
      valid: Boolean(data.valid),
      status: data.status || (data.valid ? 'ativa' : 'vencida'),
      message: data.message,
    };
    cache.set(host, { result, expiresAt: Date.now() + CACHE_TTL_MS });
    return result;
  } catch (err: any) {
    return { valid: true, status: 'sem_verificacao', message: 'Falha ao validar licença: ' + err.message };
  }
}

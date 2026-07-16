import { NextRequest, NextResponse } from 'next/server';
import { validateLicense } from '@/lib/license';

// Verifica a licença do domínio antes de servir qualquer página.
// mukabum.com (domínio "admin"/original) e localhost nunca são bloqueados —
// ver ALWAYS_ALLOWED em lib/license.ts. Falhas de rede também não bloqueiam
// (fail-open), só uma resposta explícita de licença vencida redireciona.
export async function middleware(request: NextRequest) {
  const host = request.headers.get('host') || request.nextUrl.hostname;
  const license = await validateLicense(host);

  if (!license.valid) {
    const url = request.nextUrl.clone();
    url.pathname = '/licenca-invalida';
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images|licenca-invalida|api/license).*)'],
};
